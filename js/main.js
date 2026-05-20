// --- LINEA 1: Definir todas las capas base ---
var ningunMapa = L.tileLayer('', {
        maxZoom: 21,
    attribution: ''
});
var osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap'
});

var satelital = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 17,
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri'
    
});

var googleSat = L.tileLayer('http://{s}.google.com/vt/lyrs=s,h&x={x}&y={y}&z={z}', {
    maxZoom: 20,
    subdomains:['mt0','mt1','mt2','mt3'],
    attribution: 'Google Maps'
});

// --- LINEA 2: Inicializar el mapa ---
var map = L.map('map', {
    center: [-16.214512, -67.695526], 
    zoom: 18,
    layers: [ningunMapa],
    zoomControl: false 
});

// --- INSERSIÓN DEL LOGO COROICO ---
var logoControl = L.Control.extend({
    options: {
        position: 'topleft' 
    },

    onAdd: function(map) {
        var container = L.DomUtil.create('div', 'leaflet-control-custom');
        container.innerHTML = '<img src="data/logo.png" style="width:150px; height:auto; display:block;">';
        return container;
    }
});

map.addControl(new logoControl());

L.control.scale({
    position: 'bottomleft',
    imperial: false 
}).addTo(map);

L.control.zoom({
    position: 'bottomleft'
}).addTo(map);

// --- LINEA 3: Configurar el objeto de control ---
var baseMaps = {
    "Sin Mapa Base": ningunMapa,
    "Mapa Base de Rutas": osm,
    "Imagen Satelital de Google": googleSat,
    "Imagen Satelital de ESRI": satelital,
};

// --- ACTIVAR HERRAMIENTA DE MEDICIÓN ---
var measureControl = new L.Control.Measure({
    position: 'topright',
    primaryLengthUnit: 'meters',
    secondaryLengthUnit: 'kilometers',
    primaryAreaUnit: 'sqmeters',
    secondaryAreaUnit: 'hectares',
    activeColor: '#db4a44',
    completedColor: '#8b2d2a',
    localization: 'es' 
});

measureControl.addTo(map);

const norte = L.control({position: 'topright'});
norte.onAdd = function () {
    const div = L.DomUtil.create('div', 'norte-flecha');
    div.style.padding = '5px';
    div.innerHTML = '<img src="data/norte.png" width="80" alt="Norte" style="filter: drop-shadow(10px 10px 10px rgba(0,0,0,0.5));">';
    return div;
};
norte.addTo(map);

var overlayMaps = {};
var layerControl = L.control.layers(baseMaps, overlayMaps).addTo(map);

// --- 1. Definir Estilos Profesionales ---

// Definición del patrón diagonal (Hatch) mediante SVG inyectado al iniciar
var lienzoSVG = document.createElementNS("http://www.w3.org/2000/svg", "svg");
lienzoSVG.innerHTML = `
  <defs>
    <pattern id="hatchConstruccion" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="8" stroke="#777777" stroke-width="2" />
    </pattern>
  </defs>
`;
document.body.appendChild(lienzoSVG);

// Estilo que utiliza el patrón inyectado
var estiloConstruido = { 
    "color": "#44444483",              // Borde de la construcción (Gris oscuro)
    "weight": 0.8,                     // Grosor del borde
    "fillColor": "url(#hatchConstruccion)", // Aplica el Hatch de líneas diagonales
    "fillOpacity": 0.2,               // Opacidad del patrón
    "interactive": false       // <--- AÑADIR ESTO
};

var estiloEquipamiento = { 
    "color": "#004080",        // Azul oscuro para el borde
    "weight": 0,               // Grosor del borde
    "fillColor": "#6caae9",    // Azul/Celeste para el relleno
    "fillOpacity": 0.6,         // Transparencia del relleno
    "interactive": false       // <--- AÑADIR ESTO
};

var estiloAreasVerdes = { 
    "color": "#0de65586",        // Verde oscuro para el borde
    "weight": 0,               // Grosor del borde
    "fillColor": "#69af49",    // Verde brillante para el relleno
    "fillOpacity": 0.6,         // Transparencia del relleno
    "interactive": false       // <--- AÑADIR ESTO
};

var estiloVias = { "color": "#555555", "weight": 2, "opacity": 0.1 };

var estiloPredios = { 
    "color": "#7928af",      
    "weight": 0.6,             
    "fillColor": "#eac5ffcb",  
    "fillOpacity": 0.8         
};

var estiloManzanos = { 
    "color": "#ff9900e8",      
    "weight": 1.2,             
    "fillColor": "#eea1076e",  
    "fillOpacity": 0.1,
    "interactive": false       // <--- AÑADIR ESTO         
};

var estiloDAU = { 
    "color": "#FF0000",      
    "weight": 3,             
    "fillOpacity": 0,
    "interactive": false       // <--- AÑADIR ESTO         
};
var predioSeleccionado = null;

// --- 2. Función Maestra para Cargar Capas ---
function cargarGeoJSON(archivo, nombreMenu, estilo, seMuestraAlInicio, zoomMin = 0, zoomMax = 30) {
    fetch('data/' + archivo)
        .then(response => {
            if (!response.ok) throw new Error("No se encontró el archivo: " + archivo);
            return response.json();
        })
        .then(data => {
            var capa = L.geoJSON(data, {
                pointToLayer: function (feature, latlng) {
                    if (estilo instanceof L.Icon) {
                        return L.marker(latlng, { icon: estilo });
                    } else {
                        return L.circleMarker(latlng, estilo);
                    }
                },

                style: (estilo instanceof L.Icon) ? null : estilo,

                onEachFeature: function(feature, layer) {

                    if (feature.properties && (feature.properties.MANZANO || feature.properties.LIMITE)) {
                        layer.options.interactive = false;
                        
                        if (feature.properties.MANZANO && layer.actualizarEtiquetaManzano) {
                            layer.actualizarEtiquetaManzano();
                        }
                    }

                    else if (feature.properties && feature.properties.LOTE) {
                        layer.on('click', function (e) {
                            this.setStyle({ weight: 3, color: '#ffff00' });
                        });
                    }
                    
                    if (feature.properties && feature.properties.VIA) {
                        layer.actualizarEtiqueta = function() {
                            let zoomActual = map.getZoom();
                            this.setText(null);

                            if (zoomActual >= 20) { 
                                this.setText(feature.properties.VIA, {
                                    center: true,
                                    repeat: false,
                                    offset: 0,
                                    attributes: { 
                                        'font-weight': 'bold', 
                                        'fill': '#333',
                                        'font-size': '11px',
                                        'style': 'text-shadow: 0 0 3px white;' 
                                    }
                                });
                            } else {
                                this.setText(null); 
                            }
                        };
                        layer.actualizarEtiqueta();
                    } 
                    
                    else if (feature.properties && feature.properties.LOTE) {
                        layer.actualizarEtiquetaLote = function() {
                            let zoomActual = map.getZoom();
                            
                            if (zoomActual >= 19) {
                                if (!this.getTooltip()) {
                                    this.bindTooltip(feature.properties.LOTE.toString(), {
                                        permanent: true,
                                        direction: "center",
                                        className: "etiqueta-lote", 
                                        opacity: 0.9
                                    }).openTooltip();
                                }
                            } else {
                                this.unbindTooltip(); 
                            }
                        };
                        layer.actualizarEtiquetaLote();
                    }

                    else if (feature.properties && feature.properties.MANZANO) {
                        layer.options.interactive = false; 

                        layer.actualizarEtiquetaManzano = function() {
                            let zoomActual = map.getZoom();
                            if (zoomActual >= 18 && zoomActual < 22) { 
                                if (!this.getTooltip()) {
                                    this.bindTooltip("M- " + feature.properties.MANZANO.toString(), {
                                        permanent: true,
                                        direction: "center",
                                        className: "etiqueta-manzano",
                                        interactive: false, 
                                        opacity: 0.8
                                    });
                                }
                            } else {
                                if (this.getTooltip()) this.unbindTooltip();
                            }
                        };
                        layer.actualizarEtiquetaManzano();
                    }

                    if (feature.properties) {
                        if (feature.properties.LOTE) {
                            let tablaInfo = `<div class="popup-catastro">
                                                <h3 style="margin:0 0 5px 0; color:#b35900; font-size:14px; border-bottom:1px solid #ccc;">Datos del Predio</h3>
                                                <table style="width:100%; border-collapse: collapse; font-size:12px;">`;

                            for (let key in feature.properties) {
                                tablaInfo += `<tr>
                                                <td style="padding:2px; font-weight:bold; color:#666;">${key}:</td>
                                                <td style="padding:2px;">${feature.properties[key]}</td>
                                              </tr>`;
                            }
                            tablaInfo += `</table></div>`;

                            layer.bindPopup(tablaInfo);

                        // Evento de selección visual al hacer clic
                        layer.on('click', function (e) {
                            // 1. Si ya había un predio seleccionado antes, restauramos su color violeta original
                            if (predioSeleccionado && predioSeleccionado !== this) {
                                capa.resetStyle(predioSeleccionado);
                            }

                        // 2. Pintamos el predio actual de color amarillo
                            this.setStyle({
                                weight: 3,
                                color: '#ffff00',
                                fillOpacity: 0.7
                            });

                            // 3. Guardamos este predio como el seleccionado actual
                            predioSeleccionado = this;
                        });

                        // Restaurar color original si el usuario cierra el popup haciendo clic en la 'X' o en el mapa
                        layer.on('popupclose', function() {
                            if (predioSeleccionado === this) {
                                capa.resetStyle(this);
                                predioSeleccionado = null; // Limpiamos el registro
                            }
                        });

                        } else {
                            let popupSimple = "";
                            for (let key in feature.properties) {
                                popupSimple += `<strong>${key}:</strong> ${feature.properties[key]}<br>`;
                            }
                            layer.bindPopup(popupSimple);
                        }
                    }
                } 
            });

// Control dinámico cuando el usuario mueve el zoom
            map.on('zoomend', function() {
                var zoomActual = map.getZoom();
                
                if (zoomActual < zoomMin || zoomActual > zoomMax) {
                    if (map.hasLayer(capa)) map.removeLayer(capa);
                } else {
                    if (seMuestraAlInicio && !map.hasLayer(capa)) {
                        capa.addTo(map);
                    }
                }

                capa.eachLayer(function(l) {
                    if (l.actualizarEtiqueta) l.actualizarEtiqueta();
                    if (l.actualizarEtiquetaLote) l.actualizarEtiquetaLote(); 
                    if (l.actualizarEtiquetaManzano) l.actualizarEtiquetaManzano(); 
                });
            });

            // CONTROL DE INICIO: Evaluamos el zoom en el instante en que cargan los datos
            var zoomEnCarga = map.getZoom();
            if (seMuestraAlInicio && (zoomEnCarga >= zoomMin && zoomEnCarga <= zoomMax)) {
                capa.addTo(map);
            }

            // Registrar en el control de capas de la derecha
            layerControl.addOverlay(capa, nombreMenu);

            // Filtro manual: Si activan el check desde el menú estando lejos, lo oculta de inmediato
            map.on('overlayadd', function(eo) {
                if (eo.layer === capa) {
                    var z = map.getZoom();
                    if (z < zoomMin || z > zoomMax) {
                        map.removeLayer(capa);
                    }
                }
            });

        })
        .catch(error => console.error("Error en " + archivo + ":", error));
}

// --- 3. Ejecutar las cargas en orden jerárquico ---

cargarGeoJSON('PREDIOS.geojson', 'Catastro (Predios)', estiloPredios, true,16,22);
cargarGeoJSON('VIAS.geojson', 'Red Vial', estiloVias, true,17,22);
// ÁREAS DE EQUIPAMIENTO (Sobre los manzanos y debajo de las vías)
cargarGeoJSON('AE.geojson', 'Áreas de Equipamiento', estiloEquipamiento, true, 15, 22);
cargarGeoJSON('MANZANOS.geojson', 'Manzanos', estiloManzanos, true,15,22);
// ÁREA CONSTRUIDA (Se dibuja sobre los predios, pero debajo de las vías)
cargarGeoJSON('AV.geojson', 'Áreas Verdes', estiloAreasVerdes, true, 15, 22);
cargarGeoJSON('AC.geojson', 'Área Construida', estiloConstruido, true, 20, 22);
cargarGeoJSON('DAU.geojson', 'Área Urbana (DAU)', estiloDAU, true);

// --- 4. Definir arreglo para la Leyenda ---
var capas = [
    { nombre: 'Área Urbana (DAU)', color: '#FF0000', tipo: 'borde' },
    { nombre: 'Manzanos', color: '#ff9900e8', tipo: 'borde' },
    { nombre: 'Predios / Catastro', color: '#eac5ffcb', tipo: 'poligono' },
    { nombre: 'Áreas Verdes', color: '#6aac4c', tipo: 'poligono' }, // <--- AGREGAR ESTA LÍNEA
    { nombre: 'Áreas de Equipamiento', color: '#6caae9', tipo: 'poligono' }, // <--- AGREGAR ESTA LÍNEA
    { nombre: 'Área Construida', color: '#777777', tipo: 'hatch' }, // <--- AGREGAR ESTA LÍNEA
    { nombre: 'Red Vial', color: '#555555', tipo: 'linea' }
];

var leyenda = L.control({position: 'bottomright'});

leyenda.onAdd = function (map) {
    var div = L.DomUtil.create('div', 'info legend');
    div.innerHTML = '<h4>Referencias - San Jacinto</h4>';

    capas.forEach(function(capa) {
        var simbolo = "";
        if (capa.tipo === 'borde') {
            simbolo = '<i style="border: 2px solid ' + capa.color + '; background: transparent; width: 16px; height: 16px; display: inline-block; margin-right: 8px;"></i>';
        } 
        else if (capa.tipo === 'poligono') {
            simbolo = '<i style="background: ' + capa.color + '; width: 14px; height: 14px; display: inline-block; margin-right: 8px; opacity: 0.8;"></i>';
        } 
        else if (capa.tipo === 'linea') {
            simbolo = '<i style="background: ' + capa.color + '; width: 16px; height: 2px; display: inline-block; margin-right: 8px; vertical-align: middle;margin-bottom: 1px;"></i>';
        }
        // --- NUEVA CONDICIÓN PARA EL HATCH DE CONSTRUCCIÓN ---
        else if (capa.tipo === 'hatch') {
            simbolo = '<i style="background: repeating-linear-gradient(45deg, ' + capa.color + ', ' + capa.color + ' 2px, transparent 2px, transparent 6px); border: 1px solid ' + capa.color + '; width: 14px; height: 14px; display: inline-block; margin-right: 8px;"></i>';
        }
        div.innerHTML += '<div style="margin-bottom: 5px;">' + simbolo + capa.nombre + '</div>';
    });
    return div;
};

leyenda.addTo(map);