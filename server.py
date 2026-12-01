#!/usr/bin/env python3
"""Local web server + Neural Bulgarian TTS (edge-tts) + Translator & Grammar Explainer for Здравей!"""

import hashlib
import os
import re
from pathlib import Path
from urllib.parse import quote
from aiohttp import web, ClientSession
import edge_tts

ROOT = Path(__file__).parent.resolve()
CACHE_DIR = ROOT / ".audio_cache"
CACHE_DIR.mkdir(exist_ok=True)

VOICES = {
    "kalina": "bg-BG-KalinaNeural",
    "borislav": "bg-BG-BorislavNeural",
}


async def handle_tts(request: web.Request) -> web.Response:
    text = (request.query.get("text") or "").strip()
    if not text or len(text) > 400:
        return web.Response(status=400, text="Invalid text")

    voice_key = (request.query.get("voice") or "kalina").lower()
    voice_name = VOICES.get(voice_key, VOICES["kalina"])
    slow = request.query.get("slow") in ("1", "true", "yes")
    rate = "-28%" if slow else "-5%"

    cache_key = hashlib.sha256(f"{voice_name}|{rate}|{text}".encode("utf-8")).hexdigest()[:24]
    cache_file = CACHE_DIR / f"{cache_key}.mp3"

    if not cache_file.exists():
        try:
            communicate = edge_tts.Communicate(text, voice_name, rate=rate)
            await communicate.save(str(cache_file))
        except Exception as exc:
            return web.Response(status=502, text=f"TTS generation failed: {exc}")

    return web.FileResponse(
        cache_file,
        headers={
            "Content-Type": "audio/mpeg",
            "Cache-Control": "public, max-age=86400",
        },
    )


TRANSLATE_CACHE = {}

BG_LATIN_MAP = {
    "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e",
    "ж": "zh", "з": "z", "и": "i", "й": "y", "к": "k", "л": "l",
    "м": "m", "н": "n", "о": "o", "п": "p", "р": "r", "с": "s",
    "т": "t", "у": "u", "ф": "f", "х": "h", "ц": "ts", "ч": "ch",
    "ш": "sh", "щ": "sht", "ъ": "a", "ь": "y", "ю": "yu", "я": "ya",
}


def bg_to_latin(text: str) -> str:
    """Fast local Bulgarian Cyrillic -> Latin transliteration (zero API calls)."""
    out = []
    for ch in text:
        low = ch.lower()
        if low in BG_LATIN_MAP:
            lat = BG_LATIN_MAP[low]
            out.append(lat.capitalize() if ch.isupper() else lat)
        else:
            out.append(ch)
    return "".join(out)


async def gtranslate(session: ClientSession, text: str, sl: str, tl: str):
    cache_key = (sl, tl, text.strip())
    if cache_key in TRANSLATE_CACHE:
        return TRANSLATE_CACHE[cache_key]

    headers = {"User-Agent": "Mozilla/5.0 (compatible; ZdraveiApp/1.0)"}
    errors = []

    # 1. MyMemory API (reliable on shared cloud IPs like Render)
    try:
        mm_url = f"https://api.mymemory.translated.net/get?q={quote(text)}&langpair={sl}|{tl}"
        async with session.get(mm_url, headers=headers, timeout=10) as resp:
            if resp.status == 200:
                data = await resp.json(content_type=None)
                translated = (data.get("responseData") or {}).get("translatedText") or ""
                if translated and "MYMEMORY WARNING" not in translated.upper():
                    bg_for_tr = text if sl == "bg" else translated
                    result = (translated.strip(), bg_to_latin(bg_for_tr))
                    TRANSLATE_CACHE[cache_key] = result
                    return result
            else:
                errors.append(f"MyMemory HTTP {resp.status}")
    except Exception as exc:
        errors.append(f"MyMemory: {exc}")

    # 2. Google Translate fallback
    try:
        g_url = (
            "https://translate.googleapis.com/translate_a/single"
            f"?client=gtx&sl={sl}&tl={tl}&dt=t&q={quote(text)}"
        )
        async with session.get(g_url, headers=headers, timeout=10) as resp:
            if resp.status == 200:
                data = await resp.json(content_type=None)
                translated = "".join(part[0] for part in data[0] if part and part[0]).strip()
                if translated:
                    bg_for_tr = text if sl == "bg" else translated
                    result = (translated, bg_to_latin(bg_for_tr))
                    TRANSLATE_CACHE[cache_key] = result
                    return result
            else:
                errors.append(f"Google HTTP {resp.status}")
    except Exception as exc:
        errors.append(f"Google: {exc}")

    # 3. Lingva fallback
    try:
        l_url = f"https://lingva.ml/api/v1/{sl}/{tl}/{quote(text)}"
        async with session.get(l_url, headers=headers, timeout=10) as resp:
            if resp.status == 200:
                data = await resp.json(content_type=None)
                translated = (data.get("translation") or "").strip()
                if translated:
                    bg_for_tr = text if sl == "bg" else translated
                    result = (translated, bg_to_latin(bg_for_tr))
                    TRANSLATE_CACHE[cache_key] = result
                    return result
            else:
                errors.append(f"Lingva HTTP {resp.status}")
    except Exception as exc:
        errors.append(f"Lingva: {exc}")

    raise RuntimeError("All translation providers busy (" + "; ".join(errors) + ")")


def analyze_grammar(en_text: str, bg_text: str):
    """Explain key English -> Bulgarian grammar shifts present in this sentence."""
    notes = []
    en_low = en_text.lower()
    bg_low = bg_text.lower()
    bg_words = re.findall(r"[а-яА-ЯёЁ]+", bg_low)

    # 1. Definite article ("the") suffixed to the end of nouns/adjectives
    if re.search(r"\bthe\b", en_low):
        suffixed = [w for w in bg_words if len(w) > 3 and re.search(r"(ът|ят|та|то|те)$", w)]
        example = f" (e.g. «{suffixed[0]}»)" if suffixed else ""
        notes.append({
            "title": "‘The’ goes at the END of the word",
            "detail": (
                f"Unlike English, Bulgarian has no separate word for ‘the’. Instead, it attaches "
                f"-ът/-ят (masculine), -та (feminine), -то (neuter), or -те (plural) to the end of the noun or adjective{example}."
            ),
        })

    # 2. Dropped subject pronouns (pro-drop)
    if re.search(r"\b(i|you|we|they)\b", en_low) and not re.search(r"\b(аз|ти|ние|вие|те)\b", bg_low):
        notes.append({
            "title": "Subject pronouns are often dropped",
            "detail": (
                "Bulgarian verb endings already tell you who is doing the action (I / you / we / they), "
                "so words like ‘аз’ (I) or ‘ти’ (you) are usually left out unless you want extra emphasis."
            ),
        })

    # 3. Negation with 'не' (no 'do not / don't')
    if re.search(r"\b(not|don't|doesn't|didn't|won't|can't|isn't|aren't|no)\b", en_low) or "не" in bg_words:
        notes.append({
            "title": "Simple negation with «не» (no ‘do/does’)",
            "detail": (
                "English needs helper verbs like ‘don’t’ or ‘doesn’t’. Bulgarian simply places «не» "
                "directly in front of the verb (e.g., ‘не разбирам’ = literally ‘not I-understand’)."
            ),
        })

    # 4. Questions with 'ли' or question words
    if "?" in en_text or "?" in bg_text:
        if "ли" in bg_words:
            notes.append({
                "title": "Yes/No questions use the particle «ли»",
                "detail": (
                    "Instead of adding ‘Do you...?’ at the start, Bulgarian puts the little question word «ли» "
                    "right after the verb or focused word."
                ),
            })
        else:
            notes.append({
                "title": "No ‘do/does’ helper verb in questions",
                "detail": (
                    "Bulgarian starts with the question word (какво = what, къде = where, кога = when, колко = how much) "
                    "followed directly by the verb — no ‘do’ or ‘does’ needed."
                ),
            })

    # 5. Future tense with 'ще'
    if re.search(r"\b(will|'ll|going to)\b", en_low) or "ще" in bg_words:
        notes.append({
            "title": "Future tense uses «ще» + present verb",
            "detail": (
                "Bulgarian forms the future tense by placing «ще» (shte) right before the conjugated verb — "
                "similar to English ‘will’, and «ще» never changes form!"
            ),
        })

    # 6. Infinitive replacement with 'да'
    if "да" in bg_words and re.search(r"\b(to |want|can|need|like|must|should)\b", en_low):
        notes.append({
            "title": "No infinitive — Bulgarian uses «да» + verb",
            "detail": (
                "Bulgarian doesn't have an infinitive like ‘to eat’ or ‘to go’. Instead, it connects two verbs "
                "with «да» (da) and conjugates BOTH verbs to match the speaker (e.g., ‘искам да ям’ = ‘I-want that I-eat’)."
            ),
        })

    # 7. Verb 'to be' (съм / си / е / сме / сте / са)
    if any(w in bg_words for w in ("съм", "си", "е", "сме", "сте", "са")):
        notes.append({
            "title": "‘To be’ (съм / е / са) is a short clitic",
            "detail": (
                "Forms of ‘to be’ (съм = am, си = are, е = is, сме = are, са = are) are unstressed words "
                "that normally sit in second position in the phrase rather than at the very start."
            ),
        })

    # 8. Indefinite articles ('a / an') omitted
    if re.search(r"\b(a|an)\b", en_low):
        notes.append({
            "title": "No ‘a’ or ‘an’ in Bulgarian",
            "detail": (
                "Bulgarian does not use indefinite articles (‘a’ / ‘an’). Nouns stand alone unless you specifically "
                "mean ‘one’ (един / една / едно)."
            ),
        })

    if not notes:
        notes.append({
            "title": "Direct word-for-word structure",
            "detail": (
                "This phrase maps fairly directly between English and Bulgarian! Pay attention to the Cyrillic "
                "letters and stressed syllables when listening."
            ),
        })

    return notes


def analyze_tone(en_text: str, bg_text: str):
    """Classify 'how it lands' in Bulgarian social contexts (register & tone)."""
    en_low = en_text.lower()
    bg_low = bg_text.lower()

    # 1. Spicy / Only in private (check intimate/sexual phrases first so they get the right tag)
    spicy_en = r"\b(eat your ass|ass|butt|boobs|tits|cock|pussy|cum|sex|sexy|hot|kiss me|make love|bed|bedroom|naked|strip|undress|turn me on|turned on|naughty|horny|want you|desire|spank|bite me|lick|taste you|touch you|seduce|blowjob|orgasm|moan)\b"
    spicy_bg = r"(секс|секси|дупе|дупето|задник|задника|гърди|цици|ближа|оближа|целуни ме|легло|гол|гола|съблеч|искам те|възбуд|палав|горещ|страст|оргазъм)"
    if re.search(spicy_en, en_low) or re.search(spicy_bg, bg_low):
        return {
            "tag": "Only in private",
            "emoji": "🌶️",
            "level": "spicy",
            "tip": "Explicit, flirty, or bedroom talk — strictly one-on-one with a partner, definitely NOT for casual conversation or family dinner!",
        }

    # 2. Crude / Vulgar / Harsh
    crude_en = r"\b(fuck|fucking|shit|bitch|asshole|bastard|dick|cunt|whore|slut|crap|damn|hell|shut up|idiot|moron|stupid|dumbass|suck|piss off|screw you)\b"
    crude_bg = r"(майната|шибан|еба|еби|курв|педал|боклук|идиот|глупак|тъпак|млъквай|затваряй си устата|по дяволите|пичка|хуй|гъз)"
    if re.search(crude_en, en_low) or re.search(crude_bg, bg_low):
        return {
            "tag": "Crude / Harsh",
            "emoji": "🚨",
            "level": "danger",
            "tip": "Strong or offensive tone — definitely avoid at a family dinner! Casual English swearing often lands much harsher in Bulgarian.",
        }

    # 3. Warm / Affectionate
    warm_en = r"\b(love you|miss you|sweetheart|darling|baby|honey|beautiful|gorgeous|handsome|cute|hug|kiss|my heart|my sun)\b"
    warm_bg = r"(обичам те|липсваш ми|мило|скъпа|скъпи|слънце|красив|прекрасн|прегръд|целувк|сърце|сладк)"
    if re.search(warm_en, en_low) or re.search(warm_bg, bg_low):
        return {
            "tag": "Warm / Affectionate",
            "emoji": "💛",
            "level": "warm",
            "tip": "Sweet and endearing — lands warmly with a partner, close friends, or family.",
        }

    # 4. Playful / Casual
    playful_en = r"\b(haha|lol|joke|kidding|funny|crazy|silly|dude|bro|mate|awesome|cool|cheers|party|drunk|hangover)\b"
    playful_bg = r"(шегувам|смешн|луд|луда|хайде|айде|бе\b|яко|супер|наздраве|чао|купон|пиян|брат|пич)"
    if re.search(playful_en, en_low) or re.search(playful_bg, bg_low):
        return {
            "tag": "Playful / Casual",
            "emoji": "😄",
            "level": "playful",
            "tip": "Relaxed, friendly banter — great with peers and friends, a bit informal for elders.",
        }

    # 5. Polite / Family-safe (formal Вие or polite markers)
    polite_en = r"\b(please|thank you|thanks|excuse me|sorry|could you|would you|good morning|good evening|nice to meet)\b"
    polite_bg = r"(моля|благодаря|извинете|съжалявам|здравейте|добро утро|добър ден|добър вечер|довиждане|приятно ми е|\bвие\b|\bвас\b|\bви\b)"
    if re.search(polite_en, en_low) or re.search(polite_bg, bg_low):
        return {
            "tag": "Polite / Family-safe",
            "emoji": "🤝",
            "level": "polite",
            "tip": "Respectful and safe anywhere — ideal with her family, elders, waiters, or strangers.",
        }

    # 6. Direct / Serious
    serious_en = r"\b(stop|now|immediately|must|problem|help|urgent|careful|don't|never|listen to me|serious)\b"
    serious_bg = r"(спри|веднага|трябва|проблем|помощ|внимавай|никога|сериозно|стига)"
    if re.search(serious_en, en_low) or re.search(serious_bg, bg_low) or "!" in en_text:
        return {
            "tag": "Direct / Serious",
            "emoji": "⚡",
            "level": "serious",
            "tip": "Firm and to the point — clear and natural, though adding «моля» (please) softens it if needed.",
        }

    # 7. Default: Everyday / Neutral
    return {
        "tag": "Everyday / Neutral",
        "emoji": "💬",
        "level": "neutral",
        "tip": "Natural everyday Bulgarian — safe in most casual and polite conversations.",
    }


def apply_register(bg_text: str, en_text: str, register: str):
    """Adjust Bulgarian phrasing for the chosen seriousness/register and return (bg, note)."""
    if register == "natural":
        return bg_text, None

    out = bg_text
    if register == "polite":
        replacements = [
            (r"\bЗдравей\b", "Здравейте"),
            (r"\bздравей\b", "здравейте"),
            (r"\bЧао\b", "Довиждане"),
            (r"\bчао\b", "довиждане"),
            (r"\bМерси\b", "Благодаря Ви"),
            (r"\bмерси\b", "благодаря Ви"),
            (r"\bИзвинявай\b", "Извинете"),
            (r"\bизвинявай\b", "извинете"),
            (r"\bКак си\b", "Как сте"),
            (r"\bкак си\b", "как сте"),
            (r"\bКак се казваш\b", "Как се казвате"),
            (r"\bкак се казваш\b", "как се казвате"),
            (r"\bГовориш ли\b", "Говорите ли"),
            (r"\bговориш ли\b", "говорите ли"),
            (r"\bИскаш ли\b", "Искате ли"),
            (r"\bискаш ли\b", "искате ли"),
            (r"\bМожеш ли\b", "Можете ли"),
            (r"\bможеш ли\b", "можете ли"),
        ]
        for pat, rep in replacements:
            out = re.sub(pat, rep, out)
        # Soften requests/imperatives with 'моля' if not already polite
        if not re.search(r"\b(моля|благодаря|извинете|здравейте|довиждане)\b", out.lower()):
            if out.endswith("?"):
                out = out[:-1] + ", моля?"
            elif out.endswith("!"):
                out = out[:-1] + ", моля."
            else:
                out = out.rstrip(".") + ", моля."
        note = {
            "title": "Adjusted to Polite / Family-safe (Вие form)",
            "detail": "Switched to formal plural «Вие» endings (e.g. -те) and polite softeners like «моля» — safe with elders, parents, or strangers.",
        }
        return out, note

    if register == "playful":
        replacements = [
            (r"\bЗдравейте\b", "Здравей"),
            (r"\bздравейте\b", "здравей"),
            (r"\bДовиждане\b", "Чао"),
            (r"\bдовиждане\b", "чао"),
            (r"\bБлагодаря\b", "Мерси"),
            (r"\bблагодаря\b", "мерси"),
            (r"\bИзвинете\b", "Извинявай"),
            (r"\bизвинете\b", "извинявай"),
            (r"\bКак сте\b", "Как си"),
            (r"\bкак сте\b", "как си"),
            (r"\bКак се казвате\b", "Как се казваш"),
            (r"\bГоворите ли\b", "Говориш ли"),
            (r"\bМожете ли\b", "Можеш ли"),
            (r",?\s*моля(?=[.!?]?$)", ""),
        ]
        for pat, rep in replacements:
            out = re.sub(pat, rep, out)
        out = out.strip()
        note = {
            "title": "Adjusted to Playful / Casual (ти form)",
            "detail": "Switched to informal «ти» endings and relaxed everyday equivalents (like «чао» or «мерси») used with friends and peers.",
        }
        return out, note

    if register == "serious":
        out = re.sub(r",?\s*моля(?=[.!?]?$)", "", out, flags=re.IGNORECASE).strip()
        out = re.sub(r"\bЧао\b", "Довиждане", out)
        out = re.sub(r"\bМерси\b", "Благодаря", out)
        note = {
            "title": "Adjusted to Direct / Serious",
            "detail": "Stripped casual slang and softeners so the phrasing lands firm, clear, and straight to the point.",
        }
        return out, note

    return out, None


async def handle_translate(request: web.Request) -> web.Response:
    try:
        body = await request.json()
    except Exception:
        return web.json_response({"error": "Invalid JSON"}, status=400)

    text = (body.get("text") or "").strip()
    direction = body.get("direction", "en-bg")
    register = body.get("register", "natural")
    if not text or len(text) > 300:
        return web.json_response({"error": "Please enter 1–300 characters."}, status=400)

    sl, tl = ("bg", "en") if direction == "bg-en" else ("en", "bg")

    try:
        async with ClientSession() as session:
            translated, translit = await gtranslate(session, text, sl, tl)
            en_text = translated if sl == "bg" else text
            bg_text = text if sl == "bg" else translated

            reg_note = None
            if sl == "en" and register != "natural":
                bg_text, reg_note = apply_register(bg_text, en_text, register)
                translated = bg_text
                translit = bg_to_latin(bg_text)
            elif not translit:
                translit = bg_to_latin(bg_text)

            grammar_notes = analyze_grammar(en_text, bg_text)
            if reg_note:
                grammar_notes.insert(0, reg_note)
            tone = analyze_tone(en_text, bg_text)

            return web.json_response({
                "source": text,
                "translated": translated,
                "bg": bg_text,
                "en": en_text,
                "translit": translit,
                "direction": direction,
                "register": register,
                "tone": tone,
                "grammar": grammar_notes,
            })
    except Exception as exc:
        return web.json_response({"error": f"Translation failed: {exc}"}, status=502)


async def handle_health(_request: web.Request) -> web.Response:
    return web.json_response({"ok": True, "voices": list(VOICES.keys()), "translate": True})


async def handle_index(_request: web.Request) -> web.StreamResponse:
    return web.FileResponse(ROOT / "index.html")


def create_app() -> web.Application:
    app = web.Application()
    app.router.add_get("/api/health", handle_health)
    app.router.add_get("/api/tts", handle_tts)
    app.router.add_post("/api/translate", handle_translate)
    app.router.add_get("/", handle_index)
    app.router.add_static("/", ROOT, show_index=False)
    return app


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8080))
    print(f"Serving Здравей! with Neural Bulgarian TTS & Translator on http://0.0.0.0:{port}")
    web.run_app(create_app(), host="0.0.0.0", port=port)
