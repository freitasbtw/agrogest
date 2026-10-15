"""Ilustrações Lottie originais do AgroGest, sem imagens ou dependências.

Uso: python scripts/illustrations_gen.py
24 fps, 2,5 segundos, curvas vetoriais e cores semânticas para os dois temas.
Todas terminam em um quadro legível e não precisam repetir para fazer sentido.
"""

import json
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "assets" / "animations"
FRAMES = 60
COLORS = {
    "accent": "0C502F", "soft": "EDF5F0", "ink": "315444",
    "paper": "FFFFFF", "muted": "8C8C94", "highlight": "FF6F1E",
    "warm": "FFE2CC", "ground": "D6E8DC",
}


def st(value):
    return {"a": 0, "k": value}


def keys(values):
    result = []
    for index, (frame, value) in enumerate(values):
        value = value if isinstance(value, list) else [value]
        item = {"t": frame, "s": value}
        if index < len(values) - 1:
            item.update({"i": {"x": .35, "y": 1}, "o": {"x": .25, "y": 0}})
        result.append(item)
    return {"a": 1, "k": result}


def color(role):
    value = COLORS[role]
    return [round(int(value[i:i + 2], 16) / 255, 4) for i in (0, 2, 4)] + [1]


def fill(role):
    return {"ty": "fl", "nm": f"color:{role}", "c": st(color(role)), "o": st(100), "r": 1}


def stroke(role="ink", width=2.5):
    return {"ty": "st", "nm": f"color:{role}", "c": st(color(role)), "o": st(100),
            "w": st(width), "lc": 2, "lj": 2}


def transform(x=0, y=0, scale=100, rotation=0):
    return {"ty": "tr", "p": st([x, y]), "a": st([0, 0]),
            "s": st([scale, scale]), "r": st(rotation), "o": st(100)}


def group(name, items, x=0, y=0, scale=100, rotation=0):
    return {"ty": "gr", "nm": name, "it": items + [transform(x, y, scale, rotation)]}


def shape(geometry, role=None, outline=None, width=2.5):
    items = [geometry]
    if role:
        items.append(fill(role))
    if outline:
        items.append(stroke(outline, width))
    return group("shape", items)


def rect(x, y, w, h, role, radius=4, outline=None, width=2.5):
    return shape({"ty": "rc", "p": st([x, y]), "s": st([w, h]), "r": st(radius)}, role, outline, width)


def ellipse(x, y, w, h, role, outline=None, width=2.5):
    return shape({"ty": "el", "p": st([x, y]), "s": st([w, h])}, role, outline, width)


def path(points, closed=False, ins=None, outs=None):
    zeros = [[0, 0] for _ in points]
    return {"ty": "sh", "ks": st({"v": points, "i": ins or zeros, "o": outs or zeros, "c": closed})}


def polygon(points, role, outline=None, width=2.5, ins=None, outs=None):
    return shape(path(points, True, ins, outs), role, outline, width)


def line(points, role="ink", width=2.5, ins=None, outs=None):
    return shape(path(points, False, ins, outs), outline=role, width=width)


def layer(name, items, x=0, y=0, position=None, rotation=None, scale=None, opacity=None):
    return {"ddd": 0, "ty": 4, "nm": name, "sr": 1,
            "ks": {"o": opacity or st(100), "r": rotation or st(0),
                   "p": position or st([x, y, 0]), "a": st([0, 0, 0]),
                   "s": scale or st([100, 100, 100])},
            "shapes": items, "ip": 0, "op": FRAMES, "st": 0, "bm": 0}


def bob(x, y, delay=0, amount=3):
    return keys([(0, [x, y, 0]), (12 + delay, [x, y - amount, 0]),
                 (26 + delay, [x, y, 0]), (42 + delay, [x, y - amount / 2, 0]),
                 (59, [x, y, 0])])


def appear(delay=0):
    return keys([(0, 0), (delay, 0), (delay + 10, 100)]) if delay else keys([(0, 0), (10, 100)])


def backdrop():
    return layer("landscape", [ellipse(120, 93, 166, 130, "soft"),
                                ellipse(120, 149, 200, 14, "ground"),
                                line([[24, 149], [216, 149]], "accent", 2)])


def spark(x, y, role="highlight"):
    return group("spark", [line([[x - 4, y], [x + 4, y]], role, 2),
                           line([[x, y - 4], [x, y + 4]], role, 2)])


def cow(x=0, y=0, scale=100, coat="paper"):
    """Silhueta de bovino de perfil: focinho, orelhas, manchas, patas e cauda."""
    return group("cow", [
        line([[-33, -8], [-40, -10], [-42, 5]], "ink", 3),
        rect(-22, 23, 7, 21, "ink", 2), rect(16, 23, 7, 21, "ink", 2),
        rect(-3, 1, 67, 39, coat, 14, "ink"),
        ellipse(-16, -4, 20, 23, "ground"), ellipse(10, 8, 18, 15, "ground"),
        polygon([[16, -12], [14, -26], [25, -18]], "warm", "ink", 2),
        polygon([[33, -15], [42, -27], [44, -16]], "warm", "ink", 2),
        line([[25, -25], [23, -31]], "ink", 2), line([[35, -25], [38, -31]], "ink", 2),
        rect(30, -8, 26, 39, coat, 11, "ink"),
        rect(34, 7, 28, 16, "warm", 7, "ink", 2),
        ellipse(27, -13, 3, 3, "ink"), ellipse(36, -13, 3, 3, "ink"),
        ellipse(29, 7, 2.5, 3, "ink"), ellipse(38, 7, 2.5, 3, "ink"),
    ], x, y, scale)


def coin(x=0, y=0, scale=100):
    return group("coin", [ellipse(0, 0, 34, 34, "warm", "highlight"),
                           ellipse(0, 0, 24, 24, None, "highlight", 1.5),
                           line([[4, -6], [-3, -6], [-5, -3], [-2, 0], [3, 0], [5, 3], [3, 6], [-4, 6]], "highlight", 2),
                           line([[0, -9], [0, 9]], "highlight", 2)], x, y, scale)


def farm():
    barn = [
        rect(115, 113, 82, 70, "paper", 3, "ink"),
        polygon([[69, 85], [115, 50], [161, 85]], "highlight", "ink"),
        line([[82, 80], [115, 57], [148, 80]], "warm", 2),
        rect(115, 129, 37, 39, "accent", 3),
        line([[99, 113], [131, 145]], "soft", 2), line([[131, 113], [99, 145]], "soft", 2),
        rect(115, 94, 18, 14, "warm", 2, "ink", 2),
        line([[115, 88], [115, 100]], "ink", 1.5),
    ]
    fence = [line([[28, 134], [80, 134]], "ink", 3), line([[28, 143], [80, 143]], "ink", 3)]
    fence += [rect(x, 139, 5, 22, "ink", 2) for x in (32, 54, 76)]
    return [
        layer("fence", fence), layer("barn", barn, opacity=appear()),
        layer("tree", [rect(0, 23, 5, 31, "ink", 2), ellipse(0, 0, 35, 43, "accent"),
                       line([[0, 3], [0, 20]], "ground", 2)], x=185, y=109,
              rotation=keys([(0, -5), (18, 3), (40, -2), (59, 0)])),
        layer("cloud", [rect(0, 4, 38, 12, "paper", 6), ellipse(-7, 0, 17, 18, "paper"),
                        ellipse(5, -3, 20, 22, "paper")],
              position=keys([(0, [48, 63, 0]), (59, [56, 63, 0])])),
        layer("sun", [ellipse(0, 0, 26, 26, "warm"), spark(22, 0)], x=185, y=48,
              scale=keys([(0, [85, 85, 100]), (24, [108, 108, 100]), (59, [100, 100, 100])])),
        backdrop(),
    ]


def herd():
    return [
        layer("front-cow", [cow(scale=105)], position=bob(116, 112, 4, 2)),
        layer("left-cow", [cow(scale=74, coat="warm")], position=bob(65, 91, 0, 3)),
        layer("right-cow", [cow(scale=74)], position=bob(165, 85, 8, 3)),
        layer("grass", [line([[44, 149], [40, 141]], "accent", 2),
                        line([[45, 149], [49, 138]], "accent", 2), spark(199, 57)], opacity=appear(5)),
        backdrop(),
    ]


def sale():
    truck = [
        rect(-29, -12, 86, 54, "paper", 6, "ink"),
        rect(-29, -24, 70, 17, "ground", 3),
        *[line([[x, -30], [x, -5]], "ink", 2) for x in (-53, -29, -5)],
        polygon([[17, 15], [17, -28], [47, -28], [64, -7], [64, 15]], "accent", "ink"),
        polygon([[26, -21], [43, -21], [54, -7], [26, -7]], "soft"),
        rect(44, 3, 9, 3, "ground", 1), rect(-3, 16, 144, 8, "ink", 3),
        ellipse(-43, 21, 24, 24, "ink"), ellipse(-43, 21, 11, 11, "paper"),
        ellipse(44, 21, 24, 24, "ink"), ellipse(44, 21, 11, 11, "paper"),
    ]
    return [
        layer("coin", [coin(scale=95)], position=keys([(0, [184, 32, 0]), (20, [184, 47, 0]), (36, [184, 42, 0]), (59, [184, 43, 0])]), opacity=appear(5)),
        layer("trade-arrow", [line([[77, 50], [145, 50]], "accent", 3),
                              line([[138, 43], [145, 50], [138, 57]], "accent", 3)], opacity=appear(10)),
        layer("truck", truck, position=keys([(0, [98, 113, 0]), (32, [123, 113, 0]), (45, [123, 112, 0]), (59, [123, 113, 0])])),
        layer("motion-lines", [line([[34, 107], [47, 107]], "muted", 2), line([[28, 117], [43, 117]], "muted", 2)], opacity=keys([(0, 0), (12, 100), (35, 0)])),
        backdrop(),
    ]


def receipt():
    return [polygon([[-28, -44], [28, -44], [28, 35], [21, 30], [14, 35], [7, 30], [0, 35], [-7, 30], [-14, 35], [-21, 30], [-28, 35]], "paper", "ink"),
            rect(0, -26, 31, 5, "ground", 2),
            *[line([[-15, y], [9 if y == 10 else 15, y]], "muted", 2) for y in (-12, -1, 10)],
            line([[-15, 21], [15, 21]], "highlight", 3)]


def expense():
    return [
        layer("wallet-front", [rect(107, 122, 114, 47, "accent", 8, "ink"),
                               rect(155, 118, 39, 23, "ground", 5, "ink", 2), ellipse(154, 118, 5, 5, "accent")]),
        layer("receipt", receipt(), position=keys([(0, [107, 113, 0]), (25, [107, 78, 0]), (39, [107, 81, 0]), (59, [107, 80, 0])])),
        layer("wallet-back", [rect(107, 113, 114, 65, "ground", 8, "ink")]),
        layer("coin", [coin(scale=82)], position=bob(186, 70, 4)),
        layer("detail", [spark(44, 59), line([[176, 128], [193, 128]], "highlight", 2),
                         line([[188, 123], [193, 128], [188, 133]], "highlight", 2)], opacity=appear(8)),
        backdrop(),
    ]


def weighing():
    return [
        layer("cow", [cow(scale=80)], position=bob(104, 89, 0, 2)),
        layer("needle", [line([[0, 0], [0, -10]], "highlight", 2.5)], x=176, y=70,
              rotation=keys([(0, -40), (22, 35), (36, 15), (48, 24), (59, 20)])),
        layer("dial", [ellipse(176, 70, 36, 36, "paper", "ink"),
                       *[line([[x, y], [x + dx, y + dy]], "muted", 1.5)
                         for x, y, dx, dy in [(176, 56, 0, 3), (163, 65, 3, 1), (186, 63, 2, -2)]],
                       ellipse(176, 70, 5, 5, "ink")]),
        layer("scale", [rect(115, 119, 142, 10, "ground", 4, "ink"),
                        rect(115, 137, 117, 25, "accent", 5, "ink"),
                        rect(115, 137, 32, 13, "paper", 2),
                        line([[106, 137], [124, 137]], "highlight", 3),
                        rect(176, 98, 5, 30, "ink", 2)]),
        backdrop(),
    ]


def invoice():
    sheet = [polygon([[72, 36], [138, 36], [163, 61], [163, 142], [72, 142]], "paper", "ink"),
             polygon([[138, 36], [138, 61], [163, 61]], "ground", "ink", 2),
             rect(103, 60, 30, 6, "accent", 2),
             *[line([[88, y], [145 if y != 112 else 130, y]], "muted", 2) for y in (78, 89, 100, 112)],
             rect(113, 128, 50, 5, "ground", 2)]
    return [
        layer("scanner", [line([[-44, 0], [44, 0]], "highlight", 3)],
              position=keys([(0, [117, 68, 0]), (32, [117, 120, 0]), (50, [117, 120, 0]), (59, [117, 120, 0])]),
              opacity=keys([(0, 0), (6, 100), (40, 100), (52, 0)])),
        layer("verified", [ellipse(0, 0, 37, 37, "accent"), line([[-8, 0], [-2, 6], [9, -6]], "paper", 3)],
              x=169, y=124, opacity=appear(30), scale=keys([(0, [75, 75, 100]), (32, [75, 75, 100]), (45, [110, 110, 100]), (59, [100, 100, 100])])),
        layer("document", sheet, opacity=appear()),
        layer("spark", [spark(188, 53), spark(44, 97, "accent")], opacity=appear(5)),
        backdrop(),
    ]


def loss():
    heart = polygon([[0, 22], [-26, -1], [-14, -21], [0, -11], [14, -21], [26, -1]], "warm", "ink", 2.5,
                    ins=[[-8, -7], [-2, 12], [-11, -2], [-3, -8], [-9, -2], [2, -12]],
                    outs=[[8, -7], [-2, -12], [9, -2], [3, -8], [11, -2], [2, 12]])
    return [
        layer("heart", [heart], position=bob(120, 83, 0, 2)),
        layer("care", [line([[77, 126], [98, 116], [120, 124], [142, 116], [163, 126]], "ink", 3,
                            outs=[[0, 0], [8, 0], [0, 0], [8, 0], [0, 0]]),
                       line([[85, 132], [120, 144], [155, 132]], "ink", 3)], opacity=appear()),
        layer("leaf", [ellipse(180, 77, 16, 29, "ground"), line([[180, 73], [180, 96]], "accent", 2)],
              rotation=keys([(0, -2), (26, 3), (59, 0)])),
        backdrop(),
    ]


def person(x, y, scale=100, shirt="accent"):
    return group("person", [rect(0, 31, 47, 43, shirt, 16, "ink"),
                            ellipse(0, 0, 30, 32, "warm", "ink"),
                            line([[-13, -7], [13, -7]], "ink", 4),
                            ellipse(-5, 0, 2.5, 2.5, "ink"), ellipse(5, 0, 2.5, 2.5, "ink"),
                            line([[-4, 7], [0, 9], [4, 7]], "ink", 1.5)], x, y, scale)


def team():
    return [
        layer("envelope", [rect(0, 0, 48, 33, "paper", 5, "ink"),
                           line([[-22, -14], [0, 2], [22, -14]], "highlight", 2),
                           line([[-22, 14], [-8, 3]], "ground", 2), line([[22, 14], [8, 3]], "ground", 2)],
              position=keys([(0, [120, 137, 0]), (23, [120, 114, 0]), (38, [120, 117, 0]), (59, [120, 116, 0])]),
              opacity=appear(4)),
        layer("left-person", [person(0, 0)], position=bob(78, 78, 0, 2)),
        layer("right-person", [person(0, 0, shirt="ground")], position=bob(163, 78, 6, 2)),
        layer("connection", [line([[105, 54], [132, 54]], "accent", 2),
                             line([[126, 48], [132, 54], [126, 60]], "accent", 2), spark(189, 43)], opacity=appear(10)),
        backdrop(),
    ]


def value(prop, frame=59):
    if not prop.get("a"):
        return prop["k"]
    last = prop["k"][0]["s"]
    for key in prop["k"]:
        if key["t"] <= frame:
            last = key["s"]
    return last[0] if len(last) == 1 else last


def svg_transform(ks):
    x, y = value(ks["p"])[:2]
    sx, sy = value(ks["s"])[:2]
    return f'translate({x} {y}) rotate({value(ks["r"])}) scale({sx / 100} {sy / 100})'


def svg_group(items):
    """Compila o quadro final para SVG: listas e movimento reduzido não montam o player."""
    output = []
    for item in items:
        if item["ty"] == "gr":
            output.append(svg_group(item["it"]))
    geometry = [item for item in items if item["ty"] in ("rc", "el", "sh")]
    paints = {item["ty"]: item for item in items if item["ty"] in ("fl", "st")}
    paint = f'fill="${paints["fl"]["nm"].split(":")[1]}"' if "fl" in paints else 'fill="none"'
    if "st" in paints:
        role = paints["st"]["nm"].split(":")[1]
        paint += f' stroke="${role}" stroke-width="{value(paints["st"]["w"])}" stroke-linecap="round" stroke-linejoin="round"'
    for item in geometry:
        if item["ty"] in ("rc", "el"):
            x, y = value(item["p"])
            w, h = value(item["s"])
            if item["ty"] == "rc":
                output.append(f'<rect x="{x - w / 2}" y="{y - h / 2}" width="{w}" height="{h}" rx="{value(item["r"])}" {paint}/>')
            else:
                output.append(f'<ellipse cx="{x}" cy="{y}" rx="{w / 2}" ry="{h / 2}" {paint}/>')
        else:
            curve = value(item["ks"])
            points = curve["v"]
            command = f'M {points[0][0]} {points[0][1]}'
            end = len(points) + int(curve["c"])
            for index in range(1, end):
                prev = (index - 1) % len(points)
                curr = index % len(points)
                start, finish = points[prev], points[curr]
                out_tangent, in_tangent = curve["o"][prev], curve["i"][curr]
                if any(out_tangent) or any(in_tangent):
                    command += f' C {start[0] + out_tangent[0]} {start[1] + out_tangent[1]} {finish[0] + in_tangent[0]} {finish[1] + in_tangent[1]} {finish[0]} {finish[1]}'
                else:
                    command += f' L {finish[0]} {finish[1]}'
            if curve["c"]:
                command += ' Z'
            output.append(f'<path d="{command}" {paint}/>')
    tr = next((item for item in items if item["ty"] == "tr"), None)
    markup = "".join(output)
    return f'<g transform="{svg_transform(tr)}">{markup}</g>' if tr else markup


def poster(layers):
    markup = []
    for item in reversed(layers):
        opacity = value(item["ks"]["o"]) / 100
        if opacity:
            markup.append(f'<g transform="{svg_transform(item["ks"])}" opacity="{opacity}">{svg_group(item["shapes"])}</g>')
    return '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="180" viewBox="0 0 240 180">' + "".join(markup) + '</svg>'


def lottie_order(items):
    # Grupos Lottie: o primeiro fica por cima. SVG: o último fica por cima.
    children = [{**item, "it": lottie_order(item["it"])} if item["ty"] == "gr" else item for item in items]
    if all(item["ty"] in ("gr", "tr") for item in children):
        groups = [item for item in children if item["ty"] == "gr"]
        transforms = [item for item in children if item["ty"] == "tr"]
        return list(reversed(groups)) + transforms
    return children


def generate():
    OUT.mkdir(parents=True, exist_ok=True)
    total = 0
    posters = {}
    for name, factory in {"farm": farm, "herd": herd, "sale": sale, "expense": expense,
                          "weighing": weighing, "invoice": invoice, "loss": loss, "team": team}.items():
        layers = factory()
        posters[name] = poster(layers)
        for index, item in enumerate(layers, 1):
            item["ind"] = index
            item["shapes"] = lottie_order(item["shapes"])
        data = {"v": "5.7.4", "fr": 24, "ip": 0, "op": FRAMES, "w": 240, "h": 180,
                "nm": f"AgroGest / {name}", "ddd": 0, "assets": [], "layers": layers,
                "markers": [{"tm": 59, "cm": "poster", "dr": 0}]}
        output = OUT / f"{name}.json"
        output.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
        size = output.stat().st_size
        total += size
        print(f"{name}: {size:,} bytes, {len(layers)} layers, 24 fps / 2.5 s")
    output = OUT / "posters.json"
    output.write_text(json.dumps(posters, separators=(",", ":")), encoding="utf-8")
    total += output.stat().st_size
    print(f"Static posters: {output.stat().st_size:,} bytes")
    print(f"Total: {total:,} bytes ({total / 1024:.1f} KiB)")


if __name__ == "__main__":
    generate()
