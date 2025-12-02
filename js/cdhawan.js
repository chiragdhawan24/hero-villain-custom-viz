document.addEventListener('DOMContentLoaded', async function () {
    console.log("Hello World");
    const data = await loadDataset('archive/superheroes_data.csv');
    console.log("domcontentloaded", data);
    populateDropdowns(data);
    setupDropdownListeners(data);
    setupImageHoverEffects(data);
});


function preprocessData(rawData) 
{
    // For a visually appealing Radar Chart, it would be better if all attributes of the superHero or
    // superVillain be an integer value (non-zero)
    return rawData.filter(obj => {
        for (let key in obj) {
            if (obj[key] === "null") {
                return false; 
            }
        }
        return true;
    });
}

async function loadDataset(path) {
    try {
        const rawData = await d3.csv(path);

        // Preprocessing the loaded dataset
        const preprocessedData = preprocessData(rawData);


        return preprocessedData;
    } catch (e) {
        console.error("Error loading CSV file:", e);
        return null;
    }
}

function drawSpiderChart(data, heroIndex, villainIndex) {
    const currRadarSelection = d3.select("#radarChart").selectAll("*");
    currRadarSelection.remove();
    // console.log("currRadarSelection:",currRadarSelection, typeof currRadarSelection);

    const superHero = heroIndex !== null ? data[heroIndex] : null;
    const superVillain = villainIndex !== null ? data[villainIndex] : null;

    // console.log("inside drawSpiderChart():", superHero, superVillain);
    const container = document.getElementById("radarChart");
    const width = container.clientWidth;
    const height = container.clientHeight;
    
    const attributes = ["intelligence", "strength", "speed", "durability", "power","combat"];
    const levels = 5;
    const angleSlice = (Math.PI * 2) / attributes.length;
    const maxAttributeValue = 100;
    const radius = (Math.min(width, height)/2) - 50;

    const svg = d3.select("#radarChart")
        .append("svg")
        .attr("width", "100%")
        .attr("height", "100%")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .style("background-color", "#f5f5f5")
        .append("g")
        .attr("transform", `translate(${width / 2}, ${height / 2})`);
    
    // Radius scale
    const scale = d3.scaleLinear()
        .range([0, radius])
        .domain([0, maxAttributeValue]);

    // Drawing concentric circles and the axes in the Spider Chart
    drawConcentricCircles(svg, levels, radius);
    drawAxes(svg, attributes, angleSlice, scale, maxAttributeValue);

    if(superHero){
        const radarData = attributes.map(attr => ({ axis: attr, value: +superHero[attr] }));
        drawRadarArea(svg, radarData, angleSlice, scale, "blue");
    }
    if(superVillain)
    {
        const radarData = attributes.map(attr => ({ axis: attr, value: +superVillain[attr] }));
        drawRadarArea(svg, radarData, angleSlice, scale, "red");
    }

    // Add tooltip for interactivity
    // setupTooltip(svg, superhero, radarData);
}

// Draw concentric circles
function drawConcentricCircles(svg, levels, radius) {
    for (let level = 1; level <= levels; level++) {
        svg.append("circle")
            .attr("r", (radius / levels) * level)
            .style("fill", "#ddd")
            .style("stroke", "#bbb")
            .style("fill-opacity", 0.1);
    }
}

// Draw attribute axes and labels
function drawAxes(svg, attributes, angleSlice, scale, maxAttributeValue) {
    const axis = svg.selectAll(".axis")
        .data(attributes)
        .enter()
        .append("g")
        .attr("class", "axis");

    axis.append("line")
        .attr("x1", 0)
        .attr("y1", 0)
        .attr("x2", (d, i) => scale(maxAttributeValue) * Math.cos(angleSlice * i - Math.PI / 2))
        .attr("y2", (d, i) => scale(maxAttributeValue) * Math.sin(angleSlice * i - Math.PI / 2))
        .style("stroke", "#ccc");

    axis.append("text")
        .attr("x", (d, i) => (scale(maxAttributeValue) + 35) * Math.cos(angleSlice * i - Math.PI / 2))
        .attr("y", (d, i) => (scale(maxAttributeValue) + 35) * Math.sin(angleSlice * i - Math.PI / 2))
        .attr("class", (d => {return ("attr-label " + d.toString());}))
        .style("text-anchor", "middle")
        .style("font-size", "14px")
        .style("font-weight", "bold")
        .text(d => (d.charAt(0).toUpperCase() + d.slice(1)));
}

// Draw radar area (polygon) for a superhero's attributes
function drawRadarArea(svg, radarData, angleSlice, scale, areaColor) {
    const radarLine = d3.lineRadial()
        .radius(d => scale(d.value))
        .angle((d, i) => i * angleSlice)
        .curve(d3.curveLinearClosed); // To ensure that the path closes

    const path = svg.append("path")
        .datum(radarData)
        .attr("d", radarLine)
        .attr("class", `${areaColor === 'blue' ? 'hero-area' : 'villain-area'}`)
        .style("fill", areaColor)
        .style("fill-opacity", 0.3)
        .style("stroke", areaColor)
        .style("stroke-width", 2);

    path.transition()
        .duration(1000)
        .style("fill-opacity", 0.3)
        .style("stroke-width", 2)
        .attrTween("d", function(d) {
            const interpolate = d3.interpolate([{value: 0}, {value: 0}, {value: 0}, {value: 0}, {value: 0}, {value: 0}], d);
            return function(t) {
                return radarLine(interpolate(t));
            };
        });
    
    radarData.forEach((d, i) => {
        const angle = i * angleSlice - Math.PI / 2;
        const x = (scale(d.value)+10) * Math.cos(angle);
        const y = (scale(d.value)+10) * Math.sin(angle);

        const label = svg.append("text")
            .attr("class", `value-label ${areaColor === 'blue' ? 'hero-label' : 'villain-label'}`)
            .attr("x", x)
            .attr("y", y)
            .attr("dy", "0.35em")
            .style("text-anchor", "middle")
            .style("font-size", "0px")
            .style("fill", areaColor === 'blue' ? '#0066cc' : '#cc0000')
            .style("opacity", 0)
            .text(d.value);

        // Animate label appearance
        // label.transition()
        //     .delay(1000)
        //     .duration(500)
        //     .style("font-size", "12px")
        //     .style("opacity", 0.8);
    });
}

// Tooltip setup for showing superhero details on hover
function setupTooltip(svg, superhero, radarData) {
    const tooltip = d3.select("#tooltip");

    svg.on("mouseover", function() {
        tooltip.style("visibility", "visible")
            .html(`<strong>${superhero.name}</strong><br>
                   Intelligence: ${superhero.intelligence}<br>
                   Strength: ${superhero.strength}<br>
                   Speed: ${superhero.speed}<br>
                   Durability: ${superhero.durability}<br>
                   Power: ${superhero.power}<br>
                   Combat: ${superhero.combat}`);
    })
    .on("mousemove", function(event) {
        tooltip.style("top", (event.pageY - 10) + "px")
               .style("left", (event.pageX + 10) + "px");
    })
    .on("mouseout", function() {
        tooltip.style("visibility", "hidden");
    });
}

function populateDropdowns(data) {
    const heroDropdown = document.getElementById("heroDropdown");
    const villainDropdown = document.getElementById("villainDropdown");

    // Clear existing options
    heroDropdown.innerHTML = '';
    villainDropdown.innerHTML = '';
 
    // Add placeholder options
    const heroPlaceholder = document.createElement("option");
    heroPlaceholder.value = "";
    heroPlaceholder.text = "Pick your Hero";
    heroPlaceholder.disabled = true;
    heroPlaceholder.selected = true;
    heroDropdown.add(heroPlaceholder);
 
    const villainPlaceholder = document.createElement("option");
    villainPlaceholder.value = "";
    villainPlaceholder.text = "Pick your Villain";
    villainPlaceholder.disabled = true;
    villainPlaceholder.selected = true;
    villainDropdown.add(villainPlaceholder);

    // Filter superheroes and villains
    const heroes = data.filter(d => d.alignment === "good");
    const villains = data.filter(d => d.alignment === "bad");

    // Populate hero dropdown
    heroes.forEach(hero => {
        const option = document.createElement("option");
        option.value = hero.name;
        option.text = hero.name;
        heroDropdown.add(option);
    });

    // Populate villain dropdown
    villains.forEach(villain => {
        const option = document.createElement("option");
        option.value = villain.name;
        option.text = villain.name;
        villainDropdown.add(option);
    });
}


function setupDropdownListeners(data) {
    const heroDropdown = document.getElementById("heroDropdown");
    const villainDropdown = document.getElementById("villainDropdown");

    // const heroTooltip = document.getElementById("heroTooltip");
    // const villainTooltip = document.getElementById("villainTooltip");

    heroDropdown.addEventListener("change", (event) => generateImage(event, data));
    villainDropdown.addEventListener("change", (event) => generateImage(event, data));

    heroDropdown.addEventListener("change", (event) => createDescription(event, data));
    villainDropdown.addEventListener("change", (event) => createDescription(event, data));

    heroDropdown.addEventListener("change", () => changeAttributeColors(document.getElementById("heroDropdown").value, document.getElementById("villainDropdown").value, data));
    villainDropdown.addEventListener("change", () => changeAttributeColors(document.getElementById("heroDropdown").value, document.getElementById("villainDropdown").value, data));
}

function changeAttributeColors(heroName, villainName, data) {
    if(heroName === "" || villainName === "") return;

    const villain = data.find(d => (d.name === villainName));
    const hero = data.find(d => (d.name === heroName));
    console.log("NNN");
    d3.selectAll(".attr-label")
        .style("fill", function(d) {
            console.log("dd",d, hero, villain);
            if (hero[d] !== undefined && villain[d] !== undefined) {
                // Compare hero's and villain's attribute values
                if(Number(hero[d]) > Number(villain[d])) return "blue"; 
                else if(Number(hero[d]) < Number(villain[d])) return "red";
                else return "#50C878";
            }
        });
}

function createDescription(event, data) {
    const selectedName = event.target.value;
    const villain = data.find(d => (d.name === selectedName && d.alignment === 'bad'));
    const hero = data.find(d => (d.name === selectedName && d.alignment === 'good'));
    
    if (villain) {
        villainTooltip.innerHTML = createDescriptionContent(villain, false);
            
        // Position tooltip to the left of the villain image
        const imgRect = document.getElementById("villainImage").getBoundingClientRect();
        villainTooltip.style.left = `${imgRect.left - 220}px`; // 220px accounts for the width of tooltip itself
        villainTooltip.style.top = `${imgRect.top + 100}px`;
        villainTooltip.style.opacity = '1';
        villainTooltip.style.backgroundColor = '#ffebeb';
    }

    // const heroName = event.target.value;
    // const hero = data.find(d => d.name === heroName);

    if (hero) {
        heroTooltip.innerHTML = createDescriptionContent(hero, true);
            
        // Position tooltip to the right of the hero image
        const imgRect = document.getElementById("heroImage").getBoundingClientRect();
        heroTooltip.style.left = `${imgRect.right + 20}px`;
        heroTooltip.style.top = `${imgRect.top + 100}px`;
        heroTooltip.style.opacity = '1';
        heroTooltip.style.backgroundColor = '#e6f3ff';
    }
}

// superBeing is the term used to refer to superHero or a superVillain as either can be selected.
// We don't know beforehand whose image generation we're dealing with.
function generateImage(event, data) {
    // console.log("event.target.value:", event.target.value);
    data.forEach((superBeing) => {
        if(superBeing.name === event.target.value) {
            // console.log(superBeing, "is the selected superBeing");
        
            if(superBeing.alignment === 'bad') {
                document.getElementById("villainImage").src = superBeing.url;
            }
            else if(superBeing.alignment === 'good') {
                document.getElementById("heroImage").src = superBeing.url;
            }

            // Find indices for both current selections
            const heroIndex = data.findIndex(d => d.name === document.getElementById("heroDropdown").value);
            const villainIndex = data.findIndex(d => d.name === document.getElementById("villainDropdown").value);
            
            drawSpiderChart(data, heroIndex !== -1 ? heroIndex : null, villainIndex !== -1 ? villainIndex : null);
            drawSpiderChart(data, heroIndex, villainIndex);
        }
    })
}

// Adding visual effects that take place when mouse hovers over Hero/Villain image
function setupImageHoverEffects(data) {

    const heroImg = document.getElementById("heroImage");
    const villainImg = document.getElementById("villainImage");

    // Adding hero image hover effects    
    heroImg.addEventListener("mouseenter", () => {
        const heroName = document.getElementById("heroDropdown").value;
        
        // if (hero) {
        //     heroTooltip.innerHTML = createDescriptionContent(hero, true);
            
        //     // Position tooltip to the right of the hero image
        //     const imgRect = heroImg.getBoundingClientRect();
        //     heroTooltip.style.left = `${imgRect.right + 20}px`;
        //     heroTooltip.style.top = `${imgRect.top}px`;
        //     heroTooltip.style.opacity = '1';
        // }
        
        d3.selectAll(".hero-area")
            .raise()
            .transition()
            .duration(700)
            .style("fill-opacity", 0.6)
            .style("stroke-width", "3")  // Increase stroke width
            .style("stroke-opacity", "1");
        
        d3.selectAll(".villain-area")
            .transition()
            .duration(700)
            .style("fill-opacity", 0.1)
            .style("stroke-width", "1")   // Decrease stroke width
            .style("stroke-opacity", "0.5");

        d3.selectAll(".hero-label")
            .raise()
            .transition()
            .duration(700)
            .style("opacity", 1)
            .style("font-size", "14px")
            .style("font-weight", "bold");
    });

    heroImg.addEventListener("mouseleave", () => {
        d3.selectAll(".hero-area, .villain-area")
            .transition()
            .duration(700)
            .style("fill-opacity", 0.3)
            .style("stroke-width", "2")
            .style("stroke-opacity", "1");

        d3.selectAll(".hero-label")
            .transition()
            .duration(700)
            .style("opacity", 0)
            .style("font-size", "12px")
            .style("font-weight", "normal");
    });

    // Adding villain image hover effects
    villainImg.addEventListener("mouseenter", () => {
        const villainName = document.getElementById("villainDropdown").value;
        
        // if (villain) {
        //     villainTooltip.innerHTML = createDescriptionContent(villain, false);
            
        //     // Position tooltip to the left of the villain image
        //     const imgRect = villainImg.getBoundingClientRect();
        //     villainTooltip.style.left = `${imgRect.left - 220}px`; // 220px accounts for tooltip width
        //     villainTooltip.style.top = `${imgRect.top}px`;
        //     villainTooltip.style.opacity = '1';
        // }

        d3.selectAll(".villain-area")
            .raise()
            .transition()
            .duration(700)
            .style("fill-opacity", 0.6)
            .style("stroke-width", "3")   // Increase stroke width
            .style("stroke-opacity", "1");
        
        d3.selectAll(".hero-area")
            .transition()
            .duration(700)
            .style("fill-opacity", 0.1)
            .style("stroke-width", "1")    // Decrease stroke width
            .style("stroke-opacity", "0.5");

        d3.selectAll(".villain-label")
            .raise()
            .transition()
            .duration(700)
            .style("opacity", 1)
            .style("font-size", "14px")
            .style("font-weight", "bold");
    });

    villainImg.addEventListener("mouseleave", () => {
        d3.selectAll(".hero-area, .villain-area")
            .transition()
            .duration(700)
            .style("fill-opacity", 0.3)
            .style("stroke-width", "2")
            .style("stroke-opacity", "1");

        d3.selectAll(".villain-label")
            .transition()
            .duration(700)
            .style("opacity", 0)
            .style("font-size", "12px")
            .style("font-weight", "normal");
    });
}

function createDescriptionContent(character, isHero) {
    console.log(character,isHero);
    const colorClass = isHero ? 'hero-stat' : 'villain-stat';
    return `
        <div style="border-bottom: 1px solid #ddd; margin-bottom: 8px; padding-bottom: 4px;">
            <strong>${character.name}</strong>
        </div>
        <div class="stat-row">
            <span class="stat-label">Intelligence:</span>
            <span class="${colorClass}">${character.intelligence}</span>
        </div>
        <div class="stat-row">
            <span class="stat-label">Strength:</span>
            <span class="${colorClass}">${character.strength}</span>
        </div>
        <div class="stat-row">
            <span class="stat-label">Speed:</span>
            <span class="${colorClass}">${character.speed}</span>
        </div>
        <div class="stat-row">
            <span class="stat-label">Durability:</span>
            <span class="${colorClass}">${character.durability}</span>
        </div>
        <div class="stat-row">
            <span class="stat-label">Power:</span>
            <span class="${colorClass}">${character.power}</span>
        </div>
        <div class="stat-row">
            <span class="stat-label">Combat:</span>
            <span class="${colorClass}">${character.combat}</span>
        </div>
    `;
}