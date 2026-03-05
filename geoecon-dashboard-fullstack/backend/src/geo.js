/**
 * Minimal geo lookup (country -> lat/lng/region).
 * Add more as you need. This is enough to start the map.
 */
const GEO = {
  "United States": { lat: 38.895, lng: -77.036, region: "North America" },
  "Canada": { lat: 45.421, lng: -75.697, region: "North America" },
  "Mexico": { lat: 19.433, lng: -99.133, region: "North America" },
  "Brazil": { lat: -15.793, lng: -47.882, region: "Latin America" },
  "Argentina": { lat: -34.61, lng: -58.38, region: "Latin America" },
  "Chile": { lat: -33.448, lng: -70.669, region: "Latin America" },
  "Panama": { lat: 8.983, lng: -79.52, region: "Latin America" },

  "Germany": { lat: 52.52, lng: 13.405, region: "Europe" },
  "United Kingdom": { lat: 51.507, lng: -0.128, region: "Europe" },
  "France": { lat: 48.856, lng: 2.352, region: "Europe" },
  "Netherlands": { lat: 52.367, lng: 4.904, region: "Europe" },
  "Turkey": { lat: 39.933, lng: 32.859, region: "Europe" },

  "Saudi Arabia": { lat: 24.687, lng: 46.721, region: "Middle East" },
  "United Arab Emirates": { lat: 24.453, lng: 54.377, region: "Middle East" },
  "Qatar": { lat: 25.286, lng: 51.531, region: "Middle East" },
  "Egypt": { lat: 30.044, lng: 31.236, region: "Middle East" },

  "Japan": { lat: 35.676, lng: 139.65, region: "Asia Pacific" },
  "China": { lat: 39.904, lng: 116.407, region: "Asia Pacific" },
  "India": { lat: 28.613, lng: 77.209, region: "Asia Pacific" },
  "Singapore": { lat: 1.352, lng: 103.82, region: "Asia Pacific" },
};

export function geoForCountry(country) {
  if (!country) return null;
  return GEO[country] || null;
}
