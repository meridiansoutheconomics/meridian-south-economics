
// MERIDIAN SOUTH ECONOMICS
// Economic Data Platform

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

    const urlCountry = new URLSearchParams(window.location.search)
        .get("country");

    if (urlCountry) {
        localStorage.setItem("gdpSelectedCountry", urlCountry);
    }

    let selectedCountry =
        urlCountry || localStorage.getItem("gdpSelectedCountry") || "";

    // Update indicator links on the main GDP page
    function updateIndicatorLinks(countryCode) {

        document.querySelectorAll("a.data-card").forEach(link => {

            const target = new URL(
                link.getAttribute("href"),
                window.location.href
            );

            if (countryCode) {
                target.searchParams.set("country", countryCode);
            } else {
                target.searchParams.delete("country");
            }

            link.href = target.pathname + target.search + target.hash;
        });
    }

    // Main GDP country selector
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

    // Identify the indicator page currently being viewed
   const indicatorPages = [
    {
        outputId: "gdp-current-prices-output",
        indicatorCode: "GDP_CURRENT_PRICES",
        indicatorName: "GDP (Current Prices)"
    },
    {
        outputId: "real-gdp-output",
        indicatorCode: "GDP_REAL",
        indicatorName: "Real GDP"
    },
    {
        outputId: "gdp-growth-output",
        indicatorCode: "GDP_GROWTH",
        indicatorName: "GDP Growth"
    }
];

    const activePage = indicatorPages.find(page =>
        document.getElementById(page.outputId)
    );

    // Stop if this is not an individual indicator page
    if (!activePage) return;

    const output = document.getElementById(activePage.outputId);

    if (!selectedCountry || !countryNames[selectedCountry]) {
        output.innerHTML =
            "<p>Please select a country on the main GDP page first.</p>";
        return;
    }

    const countryName = countryNames[selectedCountry];

    // Load the economic data
    fetch("data/indicators.csv")
        .then(response => {

            if (!response.ok) {
                throw new Error("Unable to load indicators.csv");
            }

            return response.text();
        })
        .then(csv => {

            // Parse CSV and preserve quoted fields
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
                    } else if (
                        (char === "\n" || char === "\r") &&
                        !insideQuotes
                    ) {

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

                if (rows.length === 0) return [];

                const headers = rows.shift().map((value, index) =>
                    index === 0
                        ? value.trim().replace(/^\uFEFF/, "")
                        : value.trim()
                );

                return rows.map(values => {

                    const record = {};

                    headers.forEach((header, index) => {
                        record[header] = (values[index] || "").trim();
                    });

                    return record;
                });
            }

            const records = parseCSV(csv);

            // Filter by country AND selected indicator
            const indicatorData = records.filter(record =>
                record.indicator_code === activePage.indicatorCode &&
                record.country_code === selectedCountry
            );

            const frequencies = ["Monthly", "Quarterly", "Annual"];

            // Choose the first available frequency
            const defaultFrequency =
                ["Quarterly", "Annual", "Monthly"].find(frequency =>
                    indicatorData.some(record =>
                        record.frequency.toLowerCase() ===
                        frequency.toLowerCase()
                    )
                ) || "Quarterly";

            // Count records by frequency
            function frequencyCount(frequency) {

                return indicatorData.filter(record =>
                    record.frequency.toLowerCase() ===
                    frequency.toLowerCase()
                ).length;
            }

            // Build the indicator heading and frequency selector
            let html = `
                <div class="data-section">

                    <h3>${escapeHTML(countryName)}</h3>

                    <p>${escapeHTML(activePage.indicatorName)}</p>

                    <label for="gdp-frequency">
                        Select Data Frequency
                    </label>

                    <select id="gdp-frequency">
            `;

            frequencies.forEach(frequency => {

                const count = frequencyCount(frequency);

                const label = count > 0
                    ? `${frequency} (${count} observations)`
                    : `${frequency} (not available yet)`;

                html += `
                    <option value="${frequency}">
                        ${label}
                    </option>
                `;
            });

            html += `
                    </select>

                    <div id="gdp-frequency-output"></div>

                </div>
            `;

            output.innerHTML = html;

            const frequencySelect =
                document.getElementById("gdp-frequency");

            const frequencyOutput =
                document.getElementById("gdp-frequency-output");

            frequencySelect.value = defaultFrequency;

            // Display only the selected frequency
            function displayFrequency(frequency) {

                const observations = indicatorData
                    .filter(record =>
                        record.frequency.toLowerCase() ===
                        frequency.toLowerCase()
                    )
                    .sort((a, b) =>
                        a.period.localeCompare(b.period)
                    );

                if (observations.length === 0) {

                    frequencyOutput.innerHTML = `
                        <p>
                            No ${escapeHTML(frequency.toLowerCase())}
                            ${escapeHTML(activePage.indicatorName)}
                            observations are currently available for
                            ${escapeHTML(countryName)}.
                        </p>
                    `;

                    return;
                }

                let tableHTML = `
                    <h3>${escapeHTML(frequency)} Data</h3>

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

                    const numericValue = Number(record.value);

                    const displayedValue = Number.isFinite(numericValue)
                        ? numericValue.toLocaleString("en-US", {
                            maximumFractionDigits: 2
                        })
                        : escapeHTML(record.value);

                    tableHTML += `
                        <tr>
                            <td>${escapeHTML(record.period)}</td>
                            <td>${displayedValue}</td>
                            <td>${escapeHTML(record.unit)}</td>
                            <td>${escapeHTML(record.source)}</td>
                        </tr>
                    `;
                });

                tableHTML += `
                            </tbody>

                        </table>

                    </div>
                `;

                frequencyOutput.innerHTML = tableHTML;
            }

            // Display the default frequency
            displayFrequency(defaultFrequency);

            // Respond to frequency selection
            frequencySelect.addEventListener("change", () => {
                displayFrequency(frequencySelect.value);
            });

            console.log(
                activePage.indicatorName + " data loaded successfully."
            );

        })
        .catch(error => {

            console.error("Error loading economic data:", error);

            output.innerHTML =
                "<p>Unable to load economic data. Please try again.</p>";
        });

    // Protect the webpage when displaying CSV text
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

{
    outputId: "gdp-growth-output",
    indicatorCode: "GDP_GROWTH",
    indicatorName: "GDP Growth"
},

