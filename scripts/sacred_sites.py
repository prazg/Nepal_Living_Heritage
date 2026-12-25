#!/usr/bin/env python3
"""Decide what kind of sacred site a record describes, from its map tags and its name.

Used by sync_sacred_sites.py and sync_monument_lists.py. The kinds are:

  temple       mandir, devalaya, shivalaya; also any Hindu place of worship whose name says nothing else
  monastery    gompa or gumba, vihara, baha, bahi
  stupa        stupa, chaitya, chorten
  math         Hindu math, kuti or ashram
  shrine       than, sthan, wayside shrine, mani wall, sacred cave
  unspecified  a Buddhist or other place of worship whose kind nobody has recorded

A name is taken at its word. Nothing here checks that the word is right.
"""

from __future__ import annotations

import re

KINDS = ("temple", "monastery", "stupa", "math", "shrine", "unspecified")
RELIGIONS = ("hindu", "buddhist", "bon", "kirat", "jain", "mixed")

# Python's \b does not work inside Devanagari words, because vowel signs do not count as letters.
_L = r"(?<![a-zāīūṣśṇ])"
_R = r"(?![a-zāīūṣśṇ])"
_DL = r"(?<![\u0900-\u0963\u0970-\u097F])"
_DR = r"(?![\u0900-\u0963\u0970-\u097F])"


def _rx(*parts: str) -> re.Pattern[str]:
    return re.compile("|".join(parts), re.IGNORECASE)


GOMPA = _rx(
    r"g[ou]e?mpa", r"g[ou]e?npa", r"gh?u[mn]b+h?a+", r"goe?mba", r"monast[eaèé]?r", r"nunnery", rf"{_L}ghyang{_R}",
    r"ch+h?[yh]*[oö]e?[iy]?(?:e)?ling", r"ch+h?oe?kh?or", r"shedru[bp]", r"गु[मन]्[बवभ]ा", r"घुम्बा", r"गो[मन]्[पब]ा", r"मोनास्ट्री",
)
VIHARA = _rx(
    rf"{_L}(?:maha|bouddha|baudh?a|buddha|bana?|ban)?[ -]?(?:vi|bi)h+a+r+a?{_R}", r"maha[ -]?(?:vi|bi)har",
    rf"[विब]िहार{_DR}", r"विहाः",
)
# Not "bibaha" (a wedding) and not Chabahil (a part of Kathmandu).
# "Buddha Bihar Mandir" and "Kutubahal Temple (Rajkriti Mahabihar)" are viharas all the same.
MAHAVIHARA = _rx(r"(?:maha|bud+h+a|b(?:ou|au|o)d+h+a) ?[vb]iha+r(?!i)", r"महा ?[विब]+हार", r"(?:बुद्ध|बौद्ध) ?[विब]+हार")
BAHA = _rx(rf"(?<!bi)(?<!vi)ba+ha+l?{_R}", rf"(?<!cha)bahi+l?{_R}", rf"बा?हा?ल{_DR}", r"बा?हाः", r"बा?हा:", rf"बहा{_DR}", rf"बा?ह[ीि]ल?{_DR}")
STUPA = _rx(
    r"st[uü]+p+a", r"stoop", r"ступа", r"chh?y?o+e?r?-?ten", r"ch[aou]rten", rf"{_L}kani (?:gate|chh?orten)", r"cha?i?th?i?ya+", rf"{_L}chib(?:h?a|aha){_R}", rf"{_L}chedi{_R}",
    r"स्त[ुू]प", r"चैत्य", r"छ्?यो?र्?ते", r"छोर्", rf"{_DL}चि[बभ]ाः?",
)
TEMPLE = _rx(
    r"mand[ie]+r+", r"mandh?ir", r"mandeer", rf"{_L}manir{_R}", rf"{_L}madir{_R}", r"mandit?r", r"te?mp[eai]*l", r"tampel", r"tample",
    r"dewa?l+aya", r"deva?laya", rf"{_L}de(?:w|v)al(?:s|haru)?{_R}", r"shi[vbw]h?[ao]?laya?", r"d[ey]o?chh?en", rf"{_L}dya[ -]?chh?e",
    rf"{_L}ma+n?du{_R}", r"lh?ak(?:h?ang|hag)",  # madu or maandu in Karnali, lhakhang in the north
    r"pagoda", rf"dega+[hl]?{_R}", r"देग[लाः]", r"manghim", r"[मम]न्दि?ी?र", r"मंदि", r"मन्िदर", rf"{_DL}मदिर", r"देवालय", r"शि[वब]ालय", rf"{_DL}देवल{_DR}", r"द्यःछ", r"मा[ङंँ]हिम",
)
MATH = _rx(
    rf"{_L}math?a?{_R}(?<!mat)(?<!mata)", rf"{_L}mutt{_R}", r"a+sh?ra+m", rf"{_L}kutt?i{_R}", r"kutir", r"akh[ad]+a", rf"{_DL}मठ{_DR}", r"आश्रम", r"कुट[ीि]", r"अखाडा",
)
THAN = _rx(rf"tha+n{_R}", rf"a?sthana?{_R}", rf"{_L}shrine", rf"थान{_DR}", rf"स्थान{_DR}")
SHRINE = _rx(
    THAN.pattern, r"statue", rf"{_L}mu?o?o?rti{_R}", rf"{_L}sali[kg]", r"cave", rf"{_L}gu(?:f|ph)a+", rf"{_L}man[ie]h?{_R}",
    r"prayer", r"kot[ -]?ghar", r"lhatho", r"मूर्ति", r"मुर्ति", rf"{_DL}माने{_DR}", r"गुफा", r"कोट ?घर",
)
OTHER_FAITH = _rx(
    r"ch(?:ur+|ru)ch", rf"{_L}christ(?!mas)", r"lord'?s?'? assembly", r"mas[jz]i[dt]", r"mosque", r"madra?s[ae]", r"mad[ar]*rasa", r"[ei]+dgah", r"karbala", rf"{_L}ma[jz]ar{_R}", r"dargah",
    r"guru? ?d[uw]+[ah]+ra", r"jehovah", r"baptist", r"assembl(?:y|ies) of god", r"kingdom ?hall", r"maranath", r"immanuel", r"bethshalom", rf"{_L}bah[aá]['’]?i (?:faith|cent|house)",
    r"prayer house", rf"{_L}haji{_R}", r"मजार", r"हाजी",
    r"चर्च", r"मस्जिद", r"मदरसा", r"ईदगाह", r"गुरु ?द्[वध]ारा", r"ख्रिष्ट", r"येशू", r"प्रार्थना भवन",
)
# Mapped as places of worship, but the name says the place is something else.
NOT_A_SITE = _rx(
    r"dh[ae]rma?sh?al?a", r"dharamsh?ala", r"mandap", r"mandali", r"bh?a[vw]an(?!i)", r"communit?y", r"museum", r"school", r"[vb]id+h?[hy]*alay", r"foundation", r"फाउन्डेसन", r"gurukul", r"hotel", r"guest ?house",
    rf"{_L}(?:inn|lodge|home|house|shop|pasal|office|club|library|resort){_R}", r"[bv]h?andar", r"parking", r"toilet", r"pokh?[ae]ri", r"talau", rf"{_L}pond{_R}", rf"{_L}kunda?{_R}", rf"{_L}tree{_R}", r"p[ie]+pal ?bot", rf"{_L}flags?{_R}",
    rf"{_L}gh?at{_R}", r"samaj", r"samiti", r"sewa", r"sadan", rf"san?sth?a{_R}", r"palace", r"ga[ou]+sh?al?a", r"cremat", r"brah?ma ?kumari", r"art of living", r"osho",
    r"vipas", r"meditation", rf"{_L}yoga{_R}", r"vidya ?pith", r"sat ?sh?[ao]ng", r"samuha", r"ken[dt]ra", r"cent(?:er|re)", rf"{_L}pati{_R}", rf"satt?al{_R}", r"falcha", r"udh?yan", rf"{_L}park{_R}", rf"{_L}code ?\d",
    r"construction", r"fortune", r"guthi", r"chautar", rf"{_L}hiti{_R}", rf"{_L}dhara{_R}", r"incense", r"kitchen", r"prachar", rf"{_L}ha[vw]an", r"oh?m shanti", r"sculpture", r"stamb", r"khamba", r"forest", rf"{_L}thati{_R}", r"nauli", r"chihan", r"open space", r"holy mountain", r"bridge", rf"gate{_R}",
    r"धर्मशाला", r"मण्डप", r"मण्डली", r"भवन", r"संग्रहालय", r"सङ्ग्रहालय", r"विद्यालय", r"गुरुकुल", r"पोखरी", rf"{_DL}कु[णन]्ड{_DR}", r"हवन", r"प्रचार", r"स्त?ट?म्[भब]", rf"{_DL}वन{_DR}", r"ठाँ?टि", r"नाउली", r"महल", r"घाट", r"समाज", r"समिति", r"सदन",
    r"गौशाला", r"ब्र?ह्?[म्मा]*कुमारी", r"विपश्यना", r"सत्सङ्ग", r"सत्संग", r"केन्द्र", rf"{_DL}पाटी{_DR}", r"सत्तल", rf"{_DL}सतल{_DR}", r"चौतार[ाी]", r"उद्यान", r"गुठी", r"निवास", r"आवास", r"पुत्री घर", r"ढुङ्गेधारा",
)
# Named after a holy place, but a business, a school or a picnic spot. These win over every other word.
NEVER = _rx(
    r"picnic", r"view ?(?:point|spot|tower)", r"school", r"college", r"campus", r"academy", r"hospital", r"health ?post", r"puja sam", r"entrance", r"ticket", rf"{_L}bell{_R}", r"(?:temple|mandir|gumba|gompa) ?gate", r"panneau", r"sign ?board", r"hotel", r"guest ?house", r"restaurant", r"resort", rf"{_L}party{_R}", r"tourist area", r"kids",
    r"bus (?:stop|park|station)", r"parking", r"toilet", r"पिक्निक", r"विद्यालय", r"मा\. ?वि", r"अस्पताल", r"एकेडेमी", r"chalchitra", rf"{_L}bal mandir", r"[vb]r?i?r?id+h+r?a+ ?sh?ra+m", r"[बव]ृद्धाश्रम",
    r"prath?is?h?th?an", r"pratish?th?an", r"प्रतिष्ठान", r"prasthan", r"प्रस्थान", rf"{_L}(?:mul )?prabesh", r"पार्किङ",
)
HINDU_NAME = _rx(
    r"mahadev", r"mahade[bo]", r"shi[vbw]h?[ao]?laya", rf"{_L}shi[vb]a?{_R}", rf"{_L}siv", r"ganesh", r"ganapati", r"[bv]ina[yi]a?k", r"durga", rf"kali(?:ni)?{_R}", r"kalika", r"kalinag", r"taleju", r"bh[iy]e?rab", r"hamuman", r"chitragupt", r"narsing", r"swamy", r"vrindavan", r"gopala", r"[iu]n?dray[ae]ni", r"harinam", rf"{_L}kul(?:deuta|dev[ti]a|ayan)?{_R}", rf"{_L}na+gh?{_R}", r"na+g ?tha+n", r"dev[iy] ?s?than", r"deb[iy] ?s?than", r"जलकन्या", r"jal ?kanya", r"panch?a? ?kanya", r"sid+ha ?baba", r"mahdeo", r"bh?aga?[wvb]a?ti", rf"d[ei][vb]i{_R}",
    r"narayan", r"[vb]ishnu", r"kri?sh?na", r"krisana", rf"{_L}ram{_R}", rf"{_L}rama?[ -]?(?:janaki|sita)", r"jan[ae]?ki", r"hanuman", r"ba?jrang", r"mahabir", r"bhaira[bvw]", r"bhimsen", r"sar[ae]?[sh]*[wbv]o?a?ti",
    r"laxmi", r"lakshmi", r"kumari", r"barah[ia]", r"bara?ham?", r"brahma?st?han", r"bhawani", r"mana?ka?mana", r"path[iy][bv]ara", r"[bv]ind[hy]*a?[bv]asini", r"masta", r"masto", r"malika", rf"{_L}mai{_R}", rf"{_L}mata{_R}",
    r"i?s[h]?wo?a?r[iae]?", r"vishwakarma", r"b[ie]?shwo?karma", r"pashupat", r"radha", r"gorakh", rf"nath{_R}", r"satya", r"santoshi", r"shani", r"sansari", r"kul ?deuta", r"kul ?de[wv]ta", r"harihar", r"jagannath", r"chandi", r"tulsi", r"radhe", rf"ling[ae]?{_R}", r"dhuni", r"dih(?:i|w)?ba+r", r"diwahar", r"kul ?de[bv]",
    r"महादेव", rf"{_DL}शिव", r"गणेश", r"[विब]िनायक", r"दुर्गा", rf"काली{_DR}", r"कालिका", r"भगवती", r"देवी", r"नारायण", r"[वब]ि[षस]्णु", r"कृष्ण", rf"{_DL}राम", r"जानकी", r"हनुमान", r"बजर", r"भैर[वब]", r"भीमसेन",
    r"सरस्वती", r"लक्ष्मी", r"कुमारी", r"[वब]ारा?ही?", r"भवानी", r"मन?कामना", r"ेश्[वब]र", r"पाथीभरा", r"विन्ध्यवासिनी", r"बिन्दबासिनी", r"माई", r"माता", r"[विब]श्वकर्मा", r"पशुपति", r"राधा", r"ब्रह्म", r"शनि", r"हरिहर", r"चण्डी", r"राधे", r"लिङ्ग", r"कुल ?देव",
)
# Names that settle the matter even where the map says Buddhist. Bhairab, Kumari and Ajima are not here: Newars of both faiths worship them.
HINDU_CORE = _rx(
    r"mahade[vbow]", r"mahdeo", rf"{_L}shi[vb]a?{_R}", r"sh?i[vbw]h?[ao]?laya", r"narayan", r"durga", r"krishna", r"hanuman", r"janaki", rf"{_L}(?:shree )?ram (?:sita|mandir|temple)", rf"kali(?:ka|mata)?{_R}", r"hindu",
    r"महादेव", rf"{_DL}शिव", r"दुर्गा", r"कृष्ण", r"हनुमान", r"हिन्दू", rf"{_DL}काली{_DR}",
)
BUDDHIST_NAME = _rx(
    rf"{_L}budd?h+a?(?:ist)?{_R}(?! ?subb)", rf"{_L}b(?:ou|au|o)d+h+a?{_R}(?! ?dev)", rf"{_L}b(?:ou|au|o)d+ha?na+th?{_R}", r"lokesh?[wv]?", r"guru rin", r"rinpo", r"padmasam", r"milarepa", rf"{_L}(?:green |white |arya )?tara{_R}", r"avalokit", r"manju?s?h?s?h?r", r"karunam[ao]ya", r"bod+h?isat", r"a(?:k|kh)sh?h?[yo]+[bv]h?ya", rf"{_L}maya ?devi", r"m[ae]itr[ei]ya", r"amitabh", r"dhamma", r"shakya ?muni", rf"{_L}karma{_R}", r"naropa", r"tilopa", r"drenpa", r"prayer", rf"{_L}man[ie]{_R}", r"mani wall", r"माने", r"tashi", r"ogyen", r"pema", r"samten",
    r"बुद्ध", r"बौद्ध", r"बौद्द", r"लोकेश्वर", r"रिन्पोछे", r"अमिताभ", r"मञ्जुश्री",
)
BON_NAME = _rx(rf"{_L}bo+n(?:po)?{_R}", rf"{_DL}बोन")
KIRAT_NAME = _rx(r"manghim", r"kirat(?!e?sh?[wv])", r"yumasam", r"मा[ङंँ]हिम", r"किरा[तँ](?!े?श्व)")  # Kirateshwar is Shiva
JAIN_NAME = _rx(rf"{_L}jaina?{_R}", rf"{_DL}जैन{_DR}")


def _last(pattern: re.Pattern[str], text: str) -> int:
    found = -1
    for match in pattern.finditer(text):
        found = match.start()
    return found


def kind_from_name(name: str) -> str | None:
    """The kind a name states, or None. When it states two, as in "Tukambahal Stupa", the last one wins."""
    gompa, stupa, vihara = (_last(p, name) for p in (GOMPA, STUPA, VIHARA))
    if max(gompa, stupa) >= 0:
        return "stupa" if stupa > max(gompa, vihara) else "monastery"
    if vihara >= 0 and (MAHAVIHARA.search(name) or not TEMPLE.search(name)):
        return "monastery"
    for kind, pattern in (("temple", TEMPLE), ("math", MATH), ("shrine", SHRINE), ("monastery", BAHA)):
        if pattern.search(name):
            return kind
    return None


def religion_from_name(name: str, kind: str | None) -> str | None:
    if KIRAT_NAME.search(name):
        return "kirat"
    if JAIN_NAME.search(name):
        return "jain"
    if kind in ("monastery", "stupa"):
        return "bon" if BON_NAME.search(name) else "buddhist"
    if HINDU_CORE.search(name):
        return "hindu"
    if BUDDHIST_NAME.search(name):
        return "buddhist"
    if kind == "math" or HINDU_NAME.search(name):
        return "hindu"
    return None


OTHER_RELIGIONS = {"christian", "muslim", "islam", "sikh", "bahai", "jewish", "shinto", "taoist", "osho", "spiritualist", "scientologist"}


def religion_from_tags(tags: dict[str, str]) -> str | None:
    """hindu, buddhist, bon, kirat, jain, mixed; "other" for any other faith; None when nothing is recorded."""
    value = tags.get("religion", "").strip().lower()
    if not value or value in {"none", "unknown", "yes"}:
        return None
    parts = {p.strip() for p in re.split(r"[;,/]", value) if p.strip()}
    if value == "multifaith" or {"hindu", "buddhist"} <= parts:
        return "mixed"
    if "bon" in parts or (parts == {"buddhist"} and re.match(r"bon", tags.get("denomination", ""), re.IGNORECASE)):
        return "bon"
    for known in ("hindu", "buddhist", "jain"):
        if known in parts:
            return known
    if any(p.startswith(("kirat", "kirant", "mundhum")) for p in parts):
        return "kirat"
    return "other" if parts & OTHER_RELIGIONS else None  # "newari" or "baun" says nothing about the faith
