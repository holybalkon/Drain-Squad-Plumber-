"""Multi-location helpers shared by build.py and one-off page edits.

LOCATIONS is a list of dicts: name, address, street, locality, region, postal, country, lat, lng, embed.
apply(html, LOCATIONS) turns the single-address footer / "Find us" block / map into a multi-location version:
  - footer: one address line per location
  - "Find us" list: one row per location with a Directions link
  - map: one iframe per location, switched by tab buttons (JS), first map visible without JS
"""
import html as H
import json
import re
from urllib.parse import quote_plus

BRAND = "Drain Squad Plumber"

LOCATIONS = [
    dict(name="Mississauga", address="2225 Erin Mills Pkwy, Mississauga, ON L5K 1T9, Canada",
         street="2225 Erin Mills Pkwy", locality="Mississauga", region="ON", postal="L5K 1T9", country="CA",
         lat=43.5307487, lng=-79.6533683,
         phone="647-788-2840", phone_tel="+16477882840",
         hours=[(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], "09:00", "17:00", "Mon–Fri", "9 am–5 pm")],
         embed="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2892.6376330162784!2d-79.6533683!3d43.5307487!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x882b43d9ba85fa09%3A0x2ab8a6a45548902f!2sDrain%20Squad%20Plumber!5e0!3m2!1sen!2sua!4v1796068337700!5m2!1sen!2sua"),
    dict(name="Etobicoke", address="56 Chauncey Ave, Etobicoke, ON M8Z 2Z4, Canada",
         street="56 Chauncey Ave", locality="Etobicoke", region="ON", postal="M8Z 2Z4", country="CA",
         lat=43.6371653, lng=-79.5266136,
         phone="647-200-5841", phone_tel="+16472005841",
         hours=[(["Monday"], "07:00", "21:00", "Mon", "7 am–9 pm"),
                (["Tuesday", "Wednesday", "Thursday"], "06:00", "21:00", "Tue–Thu", "6 am–9 pm"),
                (["Friday"], "06:30", "21:00", "Fri", "6:30 am–9 pm")],
         embed="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2887.528800881585!2d-79.52661359999999!3d43.63716529999999!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x882b376eff73e04d%3A0x6a14911e6921726c!2sDrain%20Squad%20Plumber!5e0!3m2!1sen!2sua!4v1796068385809!5m2!1sen!2sua"),
]


def esc(t):
    return H.escape(t, quote=True)


def directions_url(addr):
    return "https://www.google.com/maps/search/?api=1&query=" + quote_plus(addr)


def _iframe(loc, hidden):
    return (f'<iframe src="{loc["embed"]}" title="Map showing {BRAND} in {esc(loc["name"])}: {esc(loc["address"])}" '
            f'width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy" '
            f'referrerpolicy="strict-origin-when-cross-origin"{" hidden" if hidden else ""}></iframe>')


def place_node(l, addr):
    """JSON-LD Place for one office, with phone and opening hours when known."""
    node = {"@type": "Place", "name": f'{BRAND}, {l["name"]}', "address": addr,
            "geo": {"@type": "GeoCoordinates", "latitude": l["lat"], "longitude": l["lng"]}}
    if l.get("phone_tel"):
        node["telephone"] = l["phone_tel"]
    if l.get("hours"):
        node["openingHoursSpecification"] = [
            {"@type": "OpeningHoursSpecification", "dayOfWeek": days, "opens": o, "closes": c}
            for days, o, c, _d, _t in l["hours"]]
    return node


def hours_text(l):
    """Human text, e.g. 'Mon–Fri 9 am–5 pm. Closed Sat–Sun.'"""
    return "; ".join(f"{d} {t}" for _days, _o, _c, d, t in l["hours"]) + ". Closed Sat–Sun."


def apply_hours_phones(h, locs):
    """Replace the [Hours] placeholders and show each office's phone number."""
    if not all(l.get("hours") for l in locs):
        return h
    # contact section
    old = '<p class="contact-hours">Hours: <span class="ph">[Hours]</span></p>'
    if old in h:
        h = h.replace(old, "\n        ".join(
            f'<p class="contact-hours">{esc(l["name"])} hours: {esc(hours_text(l))}</p>' for l in locs))
    # "Find us" list
    old = '<div><dt>Hours</dt><dd><span class="ph">[Hours]</span></dd></div>'
    if old in h:
        h = h.replace(old, "\n        ".join(
            f'<div><dt>{esc(l["name"])} hours</dt><dd>{esc(hours_text(l))}</dd></div>' for l in locs))
    # footer
    old = '<p>Hours: <span class="ph">[Hours]</span></p>'
    if old in h:
        h = h.replace(old, "".join(f'<p>{esc(l["name"])} hours: {esc(hours_text(l))}</p>' for l in locs))
    # phones: main number stays first, add the other office number
    other = [l for l in locs if l.get("phone_tel") and l is not locs[0] and l["phone_tel"] != locs[0].get("phone_tel")]
    extra = "".join(f' · <a href="tel:{l["phone_tel"]}">{esc(l["phone"])}</a> ({esc(l["name"])})' for l in other)
    main = locs[0]
    link = f'<a href="tel:{main["phone_tel"]}">{esc(main["phone"])}</a>'
    for old, new in (
        (f'<div><dt>Phone</dt><dd>{link}</dd></div>', f'<div><dt>Phone</dt><dd>{link} ({esc(main["name"])}){extra}</dd></div>'),
        (f'<p>Call {link}</p>', f'<p>Call {link} ({esc(main["name"])}){extra}</p>'),
    ):
        if old in h:
            h = h.replace(old, new)
    return h


def schema_block(locs):
    """JSON-LD fragment (without outer braces) with address + location for every office."""
    addr = [{"@type": "PostalAddress", "streetAddress": l["street"], "addressLocality": l["locality"],
             "addressRegion": l["region"], "postalCode": l["postal"], "addressCountry": l["country"]} for l in locs]
    place = [place_node(l, a) for l, a in zip(locs, addr)]
    body = json.dumps({"address": addr, "location": place}, indent=2, ensure_ascii=False).split("\n")[1:-1]
    return "\n".join("    " + ln for ln in body)


def build_locate_list(h, locs):
    """Rebuild the 'Find us' <dl>: phone, address and hours per office (data-loc), shared email row.
    script.js shows only the rows of the selected city; without JS all rows are visible."""
    m = re.search(r'<dl class="locate-list">(.*?)</dl>', h, re.S)
    if not m or not all(l.get("hours") for l in locs):
        return h
    em = re.search(r'<div><dt>Email</dt>.*?</div>', m.group(1), re.S)
    rows = []
    for i, l in enumerate(locs):
        n = esc(l["name"])
        rows.append(f'<div data-loc="{i}"><dt>{n} phone</dt><dd><a href="tel:{l["phone_tel"]}">{esc(l["phone"])}</a></dd></div>')
        rows.append(f'<div data-loc="{i}"><dt>{n} address</dt><dd>{esc(l["address"])} '
                    f'<a href="{directions_url(l["address"])}" target="_blank" rel="noopener">Directions</a></dd></div>')
        rows.append(f'<div data-loc="{i}"><dt>{n} hours</dt><dd>{esc(hours_text(l))}</dd></div>')
    if em:
        rows.append(em.group(0))
    body = "\n        ".join(rows)
    return h[:m.start()] + f'<dl class="locate-list">\n        {body}\n      </dl>' + h[m.end():]


def apply(h, locs=LOCATIONS):
    nl = "\r\n" if "\r\n" in h else "\n"
    h = h.replace("\r\n", "\n")
    first = locs[0]["address"]

    # footer lines
    old = f"<p>{esc(first)}</p>"
    if old in h:
        h = h.replace(old, "".join(f'<p>{esc(l["name"])}: {esc(l["address"])}</p>' for l in locs))

    # "Find us" list rows
    old = f"<div><dt>Address</dt><dd>{esc(first)}</dd></div>"
    if old in h:
        rows = "\n        ".join(
            f'<div><dt>{esc(l["name"])}</dt><dd>{esc(l["address"])} '
            f'<a href="{directions_url(l["address"])}" target="_blank" rel="noopener">Directions</a></dd></div>' for l in locs)
        h = h.replace(old, rows)

    # map with tabs
    m = re.search(r'<div class="locate-map" role="region" aria-label="Map">\s*<iframe .*?</iframe>(\s*</div>)', h, re.S)
    if m and "map-tabs" not in h:
        tabs = "".join(
            f'<button type="button" class="map-tab{" is-active" if i == 0 else ""}" aria-pressed="{"true" if i == 0 else "false"}" data-map="{i}">{esc(l["name"])}</button>'
            for i, l in enumerate(locs))
        frames = "\n      ".join(_iframe(l, i > 0) for i, l in enumerate(locs))
        new = (f'<div class="locate-map" role="region" aria-label="Maps of our locations">\n'
               f'      {frames}{m.group(1)}')
        h = h[:m.start()] + new + h[m.end():]
        # city switch lives in the text column, not on top of the map
        h = re.sub(r'(<p class="locate-lead">.*?</p>)',
                   lambda x: x.group(1) + f'\n      <div class="map-tabs" role="group" aria-label="Choose a location">{tabs}</div>',
                   h, count=1)

    h = apply_hours_phones(h, locs)
    h = build_locate_list(h, locs)
    return h.replace("\n", nl)
