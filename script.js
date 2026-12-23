// MERIDIAN SOUTH ECONOMICS
// Economic Data Platform

document.addEventListener("DOMContentLoaded", () => {

    console.log("Economic data platform loaded.");

    const output = document.getElementById("gdp-current-prices-output");

    // Only run this display on the GDP Current Prices page
    if (!output) return;

    // Read CSV data
    fetch("data/indicators.csv")
        .then(response => {
            if (!response.ok) {
                throw new Error("Could not load indicators.csv");
            }
            return response.text();
        })
        .then(csv => {

            // Parse CSV, including fields containing quotation marks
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

                const headers = rows.shift().map(header => header.trim());

                return rows.map(values => {
                    const record = {};
                    headers.forEach((header, index) => {
                        record[header] = (values[index] || "").trim();
                    });
                    return record;
                });
            }

            const records = parseCSV(csv);

            // Select GDP Current Prices observations only
            const gdpData = records.filter(record =>
                record.indicator_code === "GDP_CURRENT_PRICES"
            );

            if (gdpData.length === 0) {
                output.innerHTML = "<p>No GDP Current Prices data found.</p>";
                return;
            }

            // Separate observations by frequency
            const frequencies = ["Monthly", "Quarterly", "Annual"];

            let html = `<p>${gdpData.length} observations available.</p>`;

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
                                        <th>Country</th>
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
                            <td>${escapeHTML(record.country)}</td>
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

            console.log("GDP Current Prices data displayed.");

        })
        .catch(error => {
            console.error("Error loading economic data:", error);
            output.innerHTML = "<p>Unable to load economic data. Please try again later.</p>";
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
