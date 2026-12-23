
document.addEventListener("DOMContentLoaded", () => {

    const countryNames = {
        ZAF: "South Africa",
        IND: "India",
        IDN: "Indonesia",
        BRA: "Brazil",
        CHN: "China",
        TWN: "Taiwan",
        KOR: "South Korea",
        RUS: "Russia",
        TUR: "Turkey",
        MEX: "Mexico",
        SAU: "Saudi Arabia",
        THA: "Thailand",
        ARE: "United Arab Emirates",
        VNM: "Vietnam",
        GBR: "United Kingdom",
        DEU: "Germany",
        FRA: "France",
        ITA: "Italy",
        ESP: "Spain",
        POL: "Poland",
        ROU: "Romania",
        NLD: "Netherlands",
        AUS: "Australia"
    };

    const countrySelect = document.getElementById("gdp-country");
    const output = document.getElementById("gdp-current-prices-output");

    const urlCountry = new URLSearchParams(window.location.search)
        .get("country");

    if (urlCountry) {
        localStorage.setItem("gdpSelectedCountry", urlCountry);
    }

    let selectedCountry =
        urlCountry || localStorage.getItem("gdpSelectedCountry") || "";

    // Update the indicator links with the selected country
    function updateIndicatorLinks(countryCode) {

        document.querySelectorAll("a.data-card").forEach(link => {

            const target = new URL(link.getAttribute("href"), window.location.href);

            if (countryCode) {
                target.searchParams.set("country", countryCode);
            } else {
                target.searchParams.delete("country");
            }

            link.href = target.pathname + target.search + target.hash;
        });
    }

    // Country selector
    if (countrySelect) {

        countrySelect.value = selectedCountry;
        updateIndicatorLinks(selectedCountry);

        countrySelect.addEventListener("change", () => {

            selectedCountry = countrySelect.value;

            if (selectedCountry) {
                localStorage.setItem("gdpSelectedCountry", selectedCountry);
            } else {
                localStorage.removeItem("gdpSelectedCountry");
            }

            updateIndicatorLinks(selectedCountry);
        });
    }

    // GDP Current Prices data display
    if (!output) return;

    const countryName = countryNames[selectedCountry];

    if (!selectedCountry) {
        output.innerHTML = "<p>Please select a country on the main GDP page first.</p>";
        return;
    }

    if (!countryName) {
        output.innerHTML = "<p>Invalid country selection.</p>";
        return;
    }

    fetch("data/indicators.csv")
        .then(response => {
            if (!response.ok) {
                throw new Error("Unable to load economic data.");
            }
            return response.text();
        })
        .then(csv => {

            function parseCSV(text) {

                const rows = [];
                let row = [];
                let field = "";
                let insideQuotes = false;

                for (let i = 0; i < text.length; i++) {

                    const char = text[i];
                    const next = text[i + 1];

                    if (char === '"' && insideQuotes && next === '"') {
                        field += '"';
                        i++;
                    } else if (char === '"') {
                        insideQuotes = !insideQuotes;
                    } else if (char === "," && !insideQuotes) {
                        row.push(field);
                        field = "";
                    } else if ((char === "\n" || char === "\r") && !insideQuotes) {

                        if (char === "\r" && next === "\n") i++;

                        row.push(field);

                        if (row.some(value => value.trim() !== "")) {
                            rows.push(row);
                        }

                        row = [];
                        field = "";

                    } else {
                        field += char;
                    }
                }

                row.push(field);

                if (row.some(value => value.trim() !== "")) {
                    rows.push(row);
                }

                const headers = rows.shift().map(value => value.trim());

                return rows.map(values => {

                    const record = {};

                    headers.forEach((header, index) => {
                        record[header] = (values[index] || "").trim();
                    });

                    return record;
                });
            }

            const records = parseCSV(csv);

            // Filter by BOTH indicator and selected country
            const gdpData = records.filter(record =>
                record.indicator_code === "GDP_CURRENT_PRICES" &&
                record.country_code === selectedCountry
            );

            // Never display another country's data
            if (gdpData.length === 0) {
                output.innerHTML = `
                    <h3>${countryName}</h3>
                    <p>GDP (Current Prices) data has not yet been added for ${countryName}.</p>
                `;
                return;
            }

            const frequencies = ["Monthly", "Quarterly", "Annual"];

            let html = `
                <h3>${countryName}</h3>
                <p>${gdpData.length} observations available.</p>
            `;

            frequencies.forEach(frequency => {

                const observations = gdpData.filter(record =>
                    record.frequency.toLowerCase() === frequency.toLowerCase()
                );

                if (observations.length === 0) return;

                html += `
                    <section class="data-section">
                        <h3>${frequency} GDP Data</h3>
                        <div class="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Period</th>
                                        <th>GDP Value</th>
                                        <th>Unit</th>
                                        <th>Source</th>
                                    </tr>
                                </thead>
                                <tbody>
                `;

                observations.forEach(record => {

                    html += `
                        <tr>
                            <td>${escapeHTML(record.period)}</td>
                            <td>${Number(record.value).toLocaleString("en-US", {
                                maximumFractionDigits: 2
                            })}</td>
                            <td>${escapeHTML(record.unit)}</td>
                            <td>${escapeHTML(record.source)}</td>
                        </tr>
                    `;
                });

                html += `
                                </tbody>
                            </table>
                        </div>
                    </section>
                `;
            });

            output.innerHTML = html;

        })
        .catch(error => {

            console.error(error);

            output.innerHTML =
                "<p>Unable to load economic data. Please try again.</p>";
        });

    function escapeHTML(value) {

        return String(value).replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

});

