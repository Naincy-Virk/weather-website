
const heroInput = document.querySelector("#city-finder");
const searchButton = document.querySelector("#search-btn");
const suggestions = document.querySelector("#suggestions");

const unitsSelect = document.querySelector(".units select");
const hourlySelect = document.querySelector(".date select");

const locationBox = document.querySelector(".location");
const locationName = document.querySelector(".location h4");
const locationDate = document.querySelector(".location h5");
const currentTemp = document.querySelector(".location p");
const currentIcon = document.querySelector("#current-icon");

const descriptions = document.querySelectorAll(".description p");
const dailyCards = document.querySelectorAll(".days");
const hourlyCards = document.querySelectorAll(".time");

let selectedCity = null;
let weatherData = null;
let unitSystem = "metric";


function getWeatherInfo(code) {

    if (code === 0) {
        return ["Clear sky", "fa-sun", "#FFD43B"];
    } else if ([1, 2].includes(code)) {
        return ["Partly cloudy", "fa-cloud-sun","#FFFFFF"];
    } else if (code === 3) {
        return ["Cloudy", "fa-cloud","#FFFFFF"];
    } else if ([45, 48].includes(code)) {
        return ["Foggy", "fa-smog","#D1D5DB"];
    } else if ([51, 53, 55, 56, 57].includes(code)) {
        return ["Drizzle", "fa-cloud-rain","#38BDF8"];
    } else if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
        return ["Rainy", "fa-cloud-showers-heavy", "#0EA5E9"];
    } else if ([71, 73, 75, 77, 85, 86].includes(code)) {
        return ["Snowy", "fa-snowflake","#A5D8FF"];
    } else if ([95, 96, 99].includes(code)) {
        return ["Thunderstorm", "fa-cloud-bolt","#A78BFA"];
    }

    return ["Weather", "fa-cloud"];
}



function formatDate(dateString) {
    const date = new Date(dateString + "T12:00:00");

    return date.toLocaleDateString("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric"
    });
}



function formatTime(timeString) {
    const hour = Number(timeString.substring(11, 13));

    if (hour === 0) return "12 AM";
    if (hour < 12) return `${hour} AM`;
    if (hour === 12) return "12 PM";

    return `${hour - 12} PM`;
}


async function searchCities(city) {

    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=5&language=en&format=json`;

    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Unable to search city");
        }

        const data = await response.json();

        suggestions.innerHTML = "";
        suggestions.style.display = "flex";

        if (!data.results) {
            suggestions.innerText = "No cities found";
            return;
        }

        data.results.forEach((city) => {

            const suggestion = document.createElement("div");

            suggestion.innerText = `${city.name}, ${city.country}`;

            suggestion.addEventListener("click", () => {
    heroInput.value = `${city.name}, ${city.country}`;
    selectedCity = city;
    suggestions.innerHTML = "";
    suggestions.style.display = "none";
    getWeather(city);
});

            suggestions.append(suggestion);
        });
        return data.results;

    } catch (error) {
        console.log(error);
    }
}



heroInput.addEventListener("input", () => {

    const city = heroInput.value.trim();
    

    selectedCity = null;

    if (city.length >= 2) {
        searchCities(city);
    } else {
        suggestions.innerHTML = "";
        suggestions.style.display = "none";
    }
});



searchButton.addEventListener("click", async () => {
    

    const city = heroInput.value.trim();

    if (city === "") {
        console.log("Enter a city");
        return;
    }

    if (selectedCity && selectedCity.name === city) {
        getWeather(selectedCity);
        return;
    }

    const results = await searchCities(city);
    if (results && results.length > 0) {
    selectedCity = results[0];
    suggestions.innerHTML = "";
suggestions.style.display = "none";
    getWeather(selectedCity);
}
});



heroInput.addEventListener("keydown", (event) => {

    if (event.key === "Enter") {
        searchButton.click();
    }
});



async function getWeather(city) {

    try {

        locationName.innerText = city.name;

        const temperatureUnit =
            unitSystem === "metric" ? "celsius" : "fahrenheit";

        const windUnit =
            unitSystem === "metric" ? "kmh" : "mph";

        const precipitationUnit =
            unitSystem === "metric" ? "mm" : "inch";

        const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.latitude}&longitude=${city.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,wind_speed_10m,weather_code&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&temperature_unit=${temperatureUnit}&wind_speed_unit=${windUnit}&precipitation_unit=${precipitationUnit}&timezone=auto&forecast_days=7`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Unable to fetch weather");
        }

        weatherData = await response.json();

        updateWeather();

    } catch (error) {
        console.log("Weather error:", error);
        locationName.innerText = "Weather unavailable";
    }
}



function updateWeather() {

    if (!weatherData) return;

    const current = weatherData.current;

    const temperatureSymbol =
        unitSystem === "metric" ? "°C" : "°F";

    const windSymbol =
        unitSystem === "metric" ? "km/h" : "mph";

    const precipitationSymbol =
        unitSystem === "metric" ? "mm" : "in";

    const weatherInfo = getWeatherInfo(current.weather_code);
    currentIcon.className = `fa-solid ${weatherInfo[1]}`;
    currentIcon.style.color = weatherInfo[2];

    
    locationName.innerText = selectedCity.name;

    const dateString = current.time.substring(0, 10);

    locationDate.innerText = formatDate(dateString);

    
    currentTemp.innerHTML = `
    <i class="fa-solid ${weatherInfo[1]}" 
    style="color: ${weatherInfo[2]}"></i>
    ${Math.round(current.temperature_2m)}
    <sub>${temperatureSymbol}</sub>
`;
    
    locationBox.title = weatherInfo[0];

    
    descriptions[0].innerText =
        `${Math.round(current.apparent_temperature)}${temperatureSymbol}`;

    
    descriptions[1].innerText =
        `${current.relative_humidity_2m}%`;

   
    descriptions[2].innerText =
        `${current.wind_speed_10m} ${windSymbol}`;

    
    descriptions[3].innerText =
        `${current.precipitation} ${precipitationSymbol}`;

    updateDailyForecast();

    updateHourlyForecast();
}



function updateDailyForecast() {

    const daily = weatherData.daily;

    dailyCards.forEach((card, index) => {

        const date = daily.time[index];

        const weather = getWeatherInfo(daily.weather_code[index]);

     card.innerHTML = `
    <p>${new Date(date + "T12:00:00").toLocaleDateString("en-US", {
        weekday: "short"
    })}</p>
    <i class="fa-solid ${weather[1]}" style="color: ${weather[2]}"></i>
    <h5>
        ${Math.round(daily.temperature_2m_max[index])}° /
        ${Math.round(daily.temperature_2m_min[index])}°
    </h5>
`;

    });

  
    hourlySelect.innerHTML = "";

    daily.time.forEach((date, index) => {

        const option = document.createElement("option");

        option.value = index;
        option.innerText = formatDate(date);

        hourlySelect.append(option);
    });
}



function updateHourlyForecast() {

    const selectedDay = Number(hourlySelect.value || 0);

    const hourly = weatherData.hourly;

    const startIndex = selectedDay * 24;

    hourlyCards.forEach((card, index) => {

        const hourIndex = startIndex + index;

        if (hourIndex >= hourly.time.length) {
            card.innerHTML = "";
            return;
        }

        const time = hourly.time[hourIndex];

        const temperature = hourly.temperature_2m[hourIndex];

        const weather = getWeatherInfo(
            hourly.weather_code[hourIndex]
        );

       card.innerHTML = `
    <div class="time-weather">
        <p>${formatTime(time)}</p>
        <i class="fa-solid ${weather[1]}" style="color: ${weather[2]}"></i>
    </div>

    <div class="time-temp">
        <h5>${Math.round(temperature)}°</h5>
    </div>
`;

    });
}



hourlySelect.addEventListener("change", () => {

    if (weatherData) {
        updateHourlyForecast();
    }

});



unitsSelect.addEventListener("change", () => {

    if (unitsSelect.value === "imperial") {
        unitSystem = "imperial";
    } else {
        unitSystem = "metric";
    }

    if (selectedCity) {
        getWeather(selectedCity);
    }

});



async function loadDefaultCity() {

    try {

        const response = await fetch(
            "https://geocoding-api.open-meteo.com/v1/search?name=Kichha&count=1&language=en&format=json"
        );

        const data = await response.json();

        if (data.results && data.results.length > 0) {

            selectedCity = data.results[0];

            

            getWeather(selectedCity);

        }

    } catch (error) {
        console.log("Default city error:", error);
    }
}



loadDefaultCity();
