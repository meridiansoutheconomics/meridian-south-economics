// MERIDIAN SOUTH ECONOMICS
// Economic Data Platform

document.addEventListener("DOMContentLoaded", () => {

    console.log("Meridian South Economics loaded.");

    fetch("data/indicators.csv")
        .then(response => response.text())
        .then(data => {
            console.log("Economic data successfully loaded.");
        })
        .catch(error => {
            console.error("Error loading economic data:", error);
        });

});
