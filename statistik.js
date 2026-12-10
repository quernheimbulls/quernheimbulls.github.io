async function ladeSpielerstatistik() {

    const response = await fetch(
        "statistik.json?t=" + Date.now()
    );

    if (!response.ok) {
        throw new Error("Spielerstatistik nicht verfügbar");
    }

    const daten = await response.json();

    const style = document.createElement("style");

    style.textContent = `
        .statistik-suche {
            width: 100%;
            max-width: 400px;
            padding: 13px;
            margin: 0 0 18px;
            background: #161616;
            color: white;
            border: 1px solid #554a30;
            border-radius: 8px;
            font-size: 15px;
        }

        .spieler-link {
            color: #d4af37;
            background: transparent;
            border: none;
            padding: 0;
            font: inherit;
            font-weight: bold;
            cursor: pointer;
            text-align: left;
        }

        .spieler-link:hover {
            text-decoration: underline;
        }

        th {
            cursor: pointer;
            user-select: none;
        }

        tbody tr:hover {
            background: #242016;
        }

        .ranking-zeile {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 13px 0;
            border-bottom: 1px solid #34302a;
        }

        .ranking-platz {
            color: #d4af37;
            font-weight: bold;
            min-width: 24px;
        }

        .ranking-wert {
            margin-left: auto;
            color: #d4af37;
            font-weight: bold;
        }

        .profil-auswahl {
            width: 100%;
            padding: 14px;
            margin-bottom: 22px;
            background: #161616;
            color: #d4af37;
            border: 1px solid #554a30;
            border-radius: 8px;
            font-size: 16px;
        }

        .profil-name {
            font-size: 28px;
            color: #d4af37;
            margin: 20px 0;
        }

        .profil-bereich {
            margin-bottom: 25px;
        }

        .sieg {
            color: #22c55e;
        }

        .niederlage {
            color: #ef4444;
        }
    `;

    document.head.appendChild(style);

    function element(tag, text, klasse) {
        const e = document.createElement(tag);

        if (text !== undefined) {
            e.textContent = text;
        }

        if (klasse) {
            e.className = klasse;
        }

        return e;
    }

    function format(wert, spalte = "") {

        if (wert === null || wert === undefined) {
            return "–";
        }

        if (
            spalte === "Datum" ||
            spalte === "datum"
        ) {
            return new Date(wert).toLocaleDateString("de-DE");
        }

        if (spalte === "Siegquote") {
            return (wert * 100).toLocaleString(
                "de-DE",
                { maximumFractionDigits: 2 }
            ) + " %";
        }

        if (
            typeof wert === "number" &&
            /average/i.test(spalte)
        ) {
            return wert.toLocaleString("de-DE", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });
        }

        if (
            spalte === "Legdifferenz" &&
            wert > 0
        ) {
            return "+" + wert;
        }

        return String(wert);
    }

    function spielerLink(name) {
        const button = element(
            "button",
            name,
            "spieler-link"
        );

        button.onclick = () => {
            zeigeProfil(name);
            showPage("spielerprofile");
        };

        return button;
    }

    function tabelle(container, zeilen, spalten, suche = true) {

        container.replaceChildren();

        let sortierung = null;
        let aufsteigend = false;
        let suchtext = "";

        if (suche) {
            const input = element(
                "input",
                undefined,
                "statistik-suche"
            );

            input.placeholder = "Suchen ...";
            input.type = "search";

            input.oninput = () => {
                suchtext = input.value.toLowerCase();
                render();
            };

            container.appendChild(input);
        }

        const wrapper = element(
            "div",
            undefined,
            "table-wrap"
        );

        const table = element("table");
        const thead = element("thead");
        const tbody = element("tbody");

        table.append(thead, tbody);
        wrapper.appendChild(table);
        container.appendChild(wrapper);

        function render() {

            thead.replaceChildren();
            tbody.replaceChildren();

            const kopf = element("tr");

            spalten.forEach(([key, label]) => {

                const pfeil = sortierung === key
                    ? (aufsteigend ? " ↑" : " ↓")
                    : "";

                const th = element(
                    "th",
                    label + pfeil
                );

                th.onclick = () => {

                    if (sortierung === key) {
                        aufsteigend = !aufsteigend;
                    } else {
                        sortierung = key;
                        aufsteigend = key === "Spieler";
                    }

                    render();
                };

                kopf.appendChild(th);
            });

            thead.appendChild(kopf);

            let liste = zeilen.filter(z =>
                Object.values(z).some(w =>
                    String(w ?? "")
                        .toLowerCase()
                        .includes(suchtext)
                )
            );

            if (sortierung) {

                liste.sort((a, b) => {

                    const x = a[sortierung];
                    const y = b[sortierung];

                    if (x == null || x === "-") return 1;
                    if (y == null || y === "-") return -1;

                    const vergleich =
                        typeof x === "number" &&
                        typeof y === "number"
                        ? x - y
                        : String(x).localeCompare(
                            String(y),
                            "de",
                            { numeric: true }
                        );

                    return aufsteigend
                        ? vergleich
                        : -vergleich;
                });
            }

            liste.forEach(z => {

                const tr = element("tr");

                spalten.forEach(([key]) => {

                    const td = element("td");

                    if (key === "Gegner" && z["Sets"] !== undefined) {

                        const button = element(
                            "button",
                            z[key] + " ↗",
                            "spieler-link"
                        );

                        button.onclick = () =>
                            zeigeSpielbericht(z);

                        td.appendChild(button);

                    } else if (key === "Spieler") {

                        td.appendChild(
                            spielerLink(z[key])
                        );

                    } else {

                        td.textContent = format(
                            z[key],
                            key
                        );
                    }

                    if (z[key] === "Sieg") {
                        td.className = "sieg";
                    }

                    if (z[key] === "Niederlage") {
                        td.className = "niederlage";
                    }

                    tr.appendChild(td);
                });

                tbody.appendChild(tr);
            });

            if (!liste.length) {

                const tr = element("tr");

                const td = element(
                    "td",
                    "Keine Daten gefunden",
                    "empty"
                );

                td.colSpan = spalten.length;
                tr.appendChild(td);
                tbody.appendChild(tr);
            }
        }

        render();
    }

    function bereich(id) {

        const section = document.getElementById(id);
        const alt = section.querySelector(".table-wrap");
        const neu = element("div");

        if (alt) {
            alt.replaceWith(neu);
        } else {
            section.appendChild(neu);
        }

        return neu;
    }

    // GESAMTSTATISTIK

    tabelle(
        bereich("gesamt"),
        daten.gesamtstatistik,
        [
            ["Spieler", "Spieler"],
            ["Mannschaftseinsaetze", "Einsätze"],
            ["Einzel", "Einzel"],
            ["Doppel", "Doppel"],
            ["Spiele gesamt", "Gesamt"],
            ["Siege", "Siege"],
            ["Niederlagen", "Niederlagen"],
            ["Siegquote", "Siegquote"],
            ["Legs gewonnen", "Legs +"],
            ["Legs verloren", "Legs −"],
            ["Legdifferenz", "Legdiff."],
            ["Ø Einzel-Average", "Ø Einzel"],
            ["Bester Einzel-Average", "Bestes Einzel"],
            ["Ø Doppel-Average", "Ø Doppel"],
            ["Bester Doppel-Average", "Bestes Doppel"]
        ]
    );

    // EINZEL UND DOPPEL

    const spielSpalten = [
        ["Spieler", "Spieler"],
        ["Spiele", "Spiele"],
        ["Siege", "Siege"],
        ["Niederlagen", "Niederlagen"],
        ["Siegquote", "Siegquote"],
        ["Ø Average", "Ø Average"],
        ["Bester Average", "Best Average"],
        ["Legs gewonnen", "Legs +"],
        ["Legs verloren", "Legs −"],
        ["Legdifferenz", "Legdiff."]
    ];

    tabelle(
        bereich("einzel"),
        daten.einzelstatistik,
        spielSpalten
    );

    tabelle(
        bereich("doppel"),
        daten.doppelstatistik,
        spielSpalten
    );

    // TOP 5 RANGLISTEN

    const ranglisten = [
        "einzel_average",
        "doppel_average",
        "einzel_siege",
        "doppel_siege",
        "gesamt_siege",
        "gesamt_einsaetze"
    ];

    document.querySelectorAll(
        "#dashboard .panel"
    ).forEach((panel, index) => {

        const key = ranglisten[index];
        const liste = daten.ranglisten[key] || [];
        const platzhalter = panel.querySelector(".placeholder");

        if (index === 5) {
            panel.querySelector("h3").textContent =
                "Gesamt – Spiele";
        }

        if (platzhalter) {
            platzhalter.remove();
        }

        liste.forEach((eintrag, i) => {

            const row = element(
                "div",
                undefined,
                "ranking-zeile"
            );

            row.append(
                element(
                    "span",
                    (i + 1) + ".",
                    "ranking-platz"
                ),
                spielerLink(eintrag.spieler),
                element(
                    "span",
                    format(
                        eintrag.wert,
                        key.includes("average")
                            ? "Average"
                            : ""
                    ),
                    "ranking-wert"
                )
            );

            panel.appendChild(row);
        });
    });

    // BESTLEISTUNGEN

    const best = daten.bestleistungen;

    function summe(key) {
        return best.reduce(
            (sum, z) => sum + (Number(z[key]) || 0),
            0
        );
    }

    const highlights = [
        summe("180er"),
        summe("Highscores 100-177"),
        summe("Highfinishes"),
        summe("Shortgames"),
        summe("Bullfinishes"),
        Math.max(
            0,
            ...best.map(
                z => Number(z["Höchstes Finish"]) || 0
            )
        ) || "–"
    ];

    document.querySelectorAll(
        "#bestleistungen .highlight strong"
    ).forEach((e, i) => {
        e.textContent = highlights[i];
    });

    const bestSpalten = [
        ["Spieler", "Spieler"],
        ["180er", "180er"],
        ["Highscores 100-177", "100–177"],
        ["Bester Highscore", "Best Score"],
        ["Highfinishes", "Highfinishes"],
        ["Höchstes Finish", "Best Finish"],
        ["Shortgames", "Shortgames"],
        ["Bestes Shortgame", "Best Shortgame"],
        ["Bullfinishes", "Bullfinishes"],
        ["Höchstes Bullfinish", "Best Bullfinish"]
    ];

    tabelle(
        bereich("bestleistungen"),
        best,
        bestSpalten
    );

    // SPIELBERICHT-DETAILANSICHT

    function zeigeSpielbericht(bericht) {

        const section = document.getElementById(
            "spielberichte"
        );

        document.getElementById(
            "spielbericht-detail"
        )?.remove();

        const box = element("div", undefined, "panel");

        box.id = "spielbericht-detail";
        box.style.marginTop = "25px";
        box.style.border = "1px solid #d4af37";
        box.style.padding = "20px";
        box.style.borderRadius = "12px";

        const schliessen = element(
            "button",
            "✕ Spielbericht schließen",
            "spieler-link"
        );

        schliessen.onclick = () => box.remove();

        box.appendChild(schliessen);

        const info = element(
            "p",
            format(bericht["Datum"], "Datum") +
            " | " + bericht["Wettbewerb"] +
            " | " + bericht["Heim/Auswärts"]
        );

        info.style.color = "#a0a0a0";
        info.style.marginTop = "20px";
        box.appendChild(info);

        const heim =
            bericht["Heim/Auswärts"] === "Heim";

        const heimteam = heim
            ? "Quernheim Bulls"
            : bericht["Gegner"];

        const gastteam = heim
            ? bericht["Gegner"]
            : "Quernheim Bulls";

        const heimsets = heim
            ? bericht["Sets gewonnen"]
            : bericht["Sets verloren"];

        const gastsets = heim
            ? bericht["Sets verloren"]
            : bericht["Sets gewonnen"];

        const scoreboard = element("div");

        scoreboard.style.display = "grid";
        scoreboard.style.gridTemplateColumns =
            "1fr auto 1fr";

        scoreboard.style.alignItems = "center";
        scoreboard.style.gap = "12px";
        scoreboard.style.textAlign = "center";
        scoreboard.style.padding = "25px 0";

        function team(name, punkte) {

            const block = element("div");
            const titel = element("h3", name);

            const score = element(
                "div", String(punkte)
            );

            score.style.fontSize = "48px";
            score.style.fontWeight = "bold";

            if (name === "Quernheim Bulls") {
                block.style.color = "#d4af37";
            }

            block.append(titel, score);

            return block;
        }

        scoreboard.append(
            team(heimteam, heimsets),
            element("h2", ":"),
            team(gastteam, gastsets)
        );

        box.appendChild(scoreboard);

        const ergebnis = element(
            "h3",
            bericht["Ergebnis"].toUpperCase(),
            bericht["Ergebnis"] === "Sieg"
                ? "sieg"
                : bericht["Ergebnis"] === "Niederlage"
                    ? "niederlage"
                    : ""
        );

        ergebnis.style.textAlign = "center";

        box.appendChild(ergebnis);

        const legs = element(
            "p",
            "Legs aus Sicht der Bulls: " +
            bericht["Legs"]
        );

        legs.style.textAlign = "center";
        legs.style.color = "#a0a0a0";

        box.appendChild(legs);

        const spiele = daten.spielerdaten
            .filter(z =>
                z.datum === bericht["Datum"] &&
                z.gegner === bericht["Gegner"] &&
                z.wettbewerb === bericht["Wettbewerb"] &&
                z.spielort === bericht["Heim/Auswärts"] &&
                z.spieltag === bericht["Spieltag"]
            )
            .sort((a,b) =>
                a.spielnummer - b.spielnummer
            );

        box.appendChild(
            element(
                "h3",
                "Begegnungen (" + spiele.length + ")"
            )
        );

        const wrapper = element(
            "div", undefined, "table-wrap"
        );

        wrapper.style.overflowX = "auto";

        const table = element("table");
        const thead = element("thead");
        const tbody = element("tbody");
        const kopf = element("tr");

        [
            "Nr.",
            "Spielart",
            "Spieler",
            "Average",
            "Legs",
            "Ergebnis"
        ].forEach(titel =>
            kopf.appendChild(element("th", titel))
        );

        thead.appendChild(kopf);

        spiele.forEach(s => {

            const tr = element("tr");
            const spieler = element("td");

            String(s.spieler)
                .split("&")
                .map(n => n.trim())
                .forEach((name, i) => {

                    if (i > 0) {
                        spieler.appendChild(
                            document.createTextNode(" & ")
                        );
                    }

                    spieler.appendChild(
                        spielerLink(name)
                    );
                });

            const status =
                s.legs_gewonnen > s.legs_verloren
                    ? "Sieg"
                    : s.legs_gewonnen < s.legs_verloren
                        ? "Niederlage"
                        : "Unentschieden";

            tr.append(
                element("td", s.spielnummer),
                element("td", s.spielart),
                spieler,
                element(
                    "td",
                    format(s.average, "Average")
                ),
                element(
                    "td",
                    s.legs_gewonnen + ":" +
                    s.legs_verloren
                ),
                element(
                    "td",
                    status,
                    status === "Sieg"
                        ? "sieg"
                        : status === "Niederlage"
                            ? "niederlage"
                            : ""
                )
            );

            tbody.appendChild(tr);
        });

        table.append(thead, tbody);
        wrapper.appendChild(table);
        box.appendChild(wrapper);

        if (spiele.length !== 14) {
            box.appendChild(
                element(
                    "p",
                    "Hinweis: Spielbericht möglicherweise unvollständig."
                )
            );
        }

        section.appendChild(box);

        box.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    // SPIELBERICHTE

    const berichte = daten.spielberichte.map(z => ({
        ...z,
        "Sets": z["Sets gewonnen"] +
            ":" + z["Sets verloren"],
        "Legs": z["Legs gewonnen"] +
            ":" + z["Legs verloren"]
    }));

    tabelle(
        bereich("spielberichte"),
        berichte,
        [
            ["Datum", "Datum"],
            ["Wettbewerb", "Wettbewerb"],
            ["Spieltag", "Spieltag"],
            ["Gegner", "Gegner"],
            ["Heim/Auswärts", "Spielort"],
            ["Sets", "Sets"],
            ["Legs", "Legs"],
            ["Ergebnis", "Ergebnis"]
        ]
    );

    // SPIELERPROFILE

    const profil = document.getElementById(
        "spielerprofile"
    );

    profil.replaceChildren();

    profil.appendChild(
        element("h2", "Spielerprofile")
    );

    const auswahl = element(
        "select",
        undefined,
        "profil-auswahl"
    );

    const namen = [...new Set([
        ...daten.gesamtstatistik.map(z => z.Spieler),
        ...best.map(z => z.Spieler)
    ])].sort((a, b) => a.localeCompare(b, "de"));

    namen.forEach(name => {

        const option = element("option", name);
        option.value = name;
        auswahl.appendChild(option);
    });

    profil.appendChild(auswahl);

    const profilInhalt = element("div");
    profil.appendChild(profilInhalt);

    function averageDiagramm(name, art) {

        const spiele = daten.spielerdaten
            .filter(z =>
                z.spielart === art &&
                String(z.spieler)
                    .split("&")
                    .map(n => n.trim())
                    .includes(name) &&
                Number.isFinite(z.average) &&
                z.datum
            )
            .sort((a, b) =>
                a.datum.localeCompare(b.datum) ||
                a.spielnummer - b.spielnummer
            );

        const box = element("div", undefined, "panel");

        box.style.margin = "20px 0";

        box.appendChild(
            element("h3", art + " – Average-Verlauf")
        );

        if (!spiele.length) {
            box.appendChild(
                element("p", "Noch keine Spiele vorhanden")
            );
            return box;
        }

        const werte = spiele.map(s => s.average);
        const durchschnitt =
            werte.reduce((a,b) => a+b, 0) / werte.length;

        const info = element("p",
            "Ø " + format(durchschnitt, "Average") +
            "  |  Bestwert: " +
            format(Math.max(...werte), "Average")
        );

        info.style.color = "#d4af37";
        box.appendChild(info);

        const ns = "http://www.w3.org/2000/svg";

        const svg = document.createElementNS(ns, "svg");

        svg.setAttribute("viewBox", "0 0 760 280");
        svg.setAttribute("width", "100%");
        svg.setAttribute("role", "img");
        svg.setAttribute(
            "aria-label",
            art + " Average-Verlauf"
        );

        function zeichnen(tag, attrs, inhalt) {

            const e = document.createElementNS(ns, tag);

            Object.entries(attrs).forEach(([k,v]) =>
                e.setAttribute(k, v)
            );

            if (inhalt !== undefined) {
                e.textContent = inhalt;
            }

            svg.appendChild(e);
            return e;
        }

        const links = 48;
        const rechts = 735;
        const oben = 20;
        const unten = 230;

        const min = Math.max(
            0,
            Math.floor((Math.min(...werte)-5)/10)*10
        );

        const max =
            Math.ceil((Math.max(...werte)+5)/10)*10;

        const x = i => spiele.length === 1
            ? (links + rechts)/2
            : links + i/(spiele.length-1)*(rechts-links);

        const y = v =>
            unten - (v-min)/(max-min)*(unten-oben);

        for (let v = min; v <= max; v += 10) {

            zeichnen("line", {
                x1: links, y1: y(v),
                x2: rechts, y2: y(v),
                stroke: "#34302a"
            });

            zeichnen("text", {
                x: links-10,
                y: y(v)+4,
                fill: "#a0a0a0",
                "font-size": 12,
                "text-anchor": "end"
            }, v);
        }

        zeichnen("line", {
            x1: links,
            y1: y(durchschnitt),
            x2: rechts,
            y2: y(durchschnitt),
            stroke: "#888888",
            "stroke-dasharray": "6 5"
        });

        const farbe = art === "Einzel"
            ? "#d4af37"
            : "#e5e5e5";

        zeichnen("polyline", {
            points: spiele.map(
                (s,i) => x(i)+","+y(s.average)
            ).join(" "),
            fill: "none",
            stroke: farbe,
            "stroke-width": 3,
            "stroke-linejoin": "round"
        });

        const details = element(
            "p",
            "Datenpunkt auswählen für Spieldetails"
        );

        details.style.color = "#d4af37";
        details.style.minHeight = "42px";

        spiele.forEach((s,i) => {

            const punkt = zeichnen("circle", {
                cx: x(i),
                cy: y(s.average),
                r: 5,
                fill: farbe,
                stroke: "#090909",
                "stroke-width": 2,
                tabindex: 0
            });

            punkt.style.cursor = "pointer";

            const beschreibung =
                new Date(s.datum)
                    .toLocaleDateString("de-DE") +
                " | " + s.gegner +
                " | Spiel " + s.spielnummer +
                " | Average: " +
                format(s.average, "Average");

            const title = document.createElementNS(
                ns, "title"
            );

            title.textContent = beschreibung;
            punkt.appendChild(title);

            punkt.onclick = punkt.onmouseenter =
            punkt.onfocus = () => {
                details.textContent = beschreibung;
            };

            if (
                i === 0 ||
                i === spiele.length-1 ||
                i % Math.ceil(spiele.length/7) === 0
            ) {
                zeichnen("text", {
                    x: x(i),
                    y: 252,
                    fill: "#a0a0a0",
                    "font-size": 11,
                    "text-anchor": "middle"
                }, new Date(s.datum).toLocaleDateString(
                    "de-DE",
                    {day:"2-digit", month:"2-digit"}
                ));
            }
        });

        box.append(svg, details);

        const hinweis = element(
            "p",
            "Gestrichelte Linie: Saison-Durchschnitt. " +
            "Jeder Punkt entspricht einem absolvierten Spiel."
        );

        hinweis.style.color = "#a0a0a0";
        hinweis.style.fontSize = "12px";

        box.appendChild(hinweis);

        return box;
    }

    function zeigeProfil(name) {

        auswahl.value = name;
        profilInhalt.replaceChildren();

        profilInhalt.appendChild(
            element("h3", name, "profil-name")
        );

        const gesamt = daten.gesamtstatistik.find(
            z => z.Spieler === name
        ) || {};

        const kacheln = [
            ["Mannschaftseinsaetze", "Einsätze"],
            ["Spiele gesamt", "Spiele"],
            ["Siege", "Siege"],
            ["Niederlagen", "Niederlagen"],
            ["Siegquote", "Siegquote"],
            ["Legdifferenz", "Legdifferenz"],
            ["Ø Einzel-Average", "Ø Einzel"],
            ["Ø Doppel-Average", "Ø Doppel"]
        ];

        const grid = element(
            "div",
            undefined,
            "stats"
        );

        kacheln.forEach(([key, label]) => {

            const karte = element(
                "div",
                undefined,
                "stat"
            );

            karte.append(
                element(
                    "strong",
                    format(gesamt[key], key)
                ),
                element("span", label)
            );

            grid.appendChild(karte);
        });

        profilInhalt.appendChild(grid);

        profilInhalt.appendChild(
            averageDiagramm(name, "Einzel")
        );

        profilInhalt.appendChild(
            averageDiagramm(name, "Doppel")
        );

        profilInhalt.appendChild(
            element("h2", "Persönliche Bestleistungen")
        );

        const bestBox = element(
            "div",
            undefined,
            "profil-bereich"
        );

        profilInhalt.appendChild(bestBox);

        tabelle(
            bestBox,
            best.filter(z => z.Spieler === name),
            bestSpalten.slice(1),
            false
        );

        profilInhalt.appendChild(
            element("h2", "Persönliche Spiele")
        );

        const spiele = daten.spielerdaten.filter(z =>
            String(z.spieler)
                .split("&")
                .map(n => n.trim())
                .includes(name)
        ).map(z => ({
            ...z,
            "Ergebnis": z.sieg ? "Sieg" :
                z.legs_gewonnen === z.legs_verloren
                    ? "Unentschieden"
                    : "Niederlage",
            "Legs": z.legs_gewonnen +
                ":" + z.legs_verloren
        }));

        const spieleBox = element("div");
        profilInhalt.appendChild(spieleBox);

        tabelle(
            spieleBox,
            spiele,
            [
                ["datum", "Datum"],
                ["wettbewerb", "Wettbewerb"],
                ["gegner", "Gegner"],
                ["spielart", "Spielart"],
                ["spielnummer", "Spielnummer"],
                ["average", "Average"],
                ["Legs", "Legs"],
                ["Ergebnis", "Ergebnis"]
            ]
        );
    }

    auswahl.onchange = () => {
        zeigeProfil(auswahl.value);
    };

    if (namen.length) {
        zeigeProfil(namen[0]);
    }

    console.log("Spielerstatistik erfolgreich geladen");
}

ladeSpielerstatistik().catch(fehler => {
    console.error(fehler);
});
