import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Body, Ecliptic, EclipticGeoMoon, GeoVector, MakeTime, SunPosition } from "astronomy-engine";
import { ascendantLongitude, computeChart, siderealLongitude } from "./engine";
import { tropicalLongitude } from "./positions";
import { tropicalAscendant } from "./positions";
import { computeVedicChart } from "./parashara";
import { lahiriAyanamsa, norm360 } from "./constants";

describe("astrology engine geocentric longitudes", () => {
  it("calculates the Sun, Moon, and planets geocentrically in sidereal zodiac", () => {
    const date = new Date("2026-10-09T06:00:00.000Z");
    const t = MakeTime(date);
    const ay = lahiriAyanamsa(date);

    const expectedSun = norm360(SunPosition(date).elon - ay);
    const expectedMoon = norm360(EclipticGeoMoon(t).lon - ay);
    assert.ok(Math.abs(siderealLongitude(Body.Sun, date) - expectedSun) < 1e-8);
    assert.ok(Math.abs(siderealLongitude(Body.Moon, date) - expectedMoon) < 1e-8);

    const cases = [
      ["Mercury", Body.Mercury],
      ["Venus", Body.Venus],
      ["Mars", Body.Mars],
      ["Jupiter", Body.Jupiter],
      ["Saturn", Body.Saturn],
    ] as const;

    for (const [name, body] of cases) {
      const expectedTrop = norm360(Ecliptic(GeoVector(body, t, true)).elon);
      const expectedSid = norm360(expectedTrop - ay);
      assert.ok(Math.abs(tropicalLongitude(name, date) - expectedTrop) < 1e-8, name + " tropical");
      assert.ok(Math.abs(siderealLongitude(body, date) - expectedSid) < 1e-8, name + " sidereal");
    }
  });

  it("computes a complete daily chart with geocentric Sun and Moon signs", () => {
    const chart = computeChart({
      year: 2005,
      month: 11,
      day: 9,
      hour: 11,
      minute: 18,
      lat: 15.49,
      lon: 73.83,
      timeKnown: true,
    });

    assert.equal(chart.sunRashi.sanskrit, "Tula");
    assert.equal(chart.moonRashi.sanskrit, "Makara");
  });

  it("calculates the eastern-horizon Ascendant and whole-sign houses", () => {
    const references = [
      {
        label: "Narendra Modi",
        date: new Date("1950-09-17T05:30:00.000Z"),
        lat: 23.78593,
        lon: 72.63893,
        ascendantSign: "Scorpio",
        ascendantDegree: 1.26,
        houses: { Sun: 11, Moon: 1, Mars: 1, Jupiter: 4 },
      },
      {
        label: "India independence",
        date: new Date("1947-08-14T18:30:00.000Z"),
        lat: 28.6139,
        lon: 77.209,
        ascendantSign: "Taurus",
        ascendantDegree: 7.73,
        houses: { Sun: 3, Moon: 3, Mars: 2, Jupiter: 6 },
      },
    ] as const;

    for (const reference of references) {
      const chart = computeVedicChart(reference.date, reference.lat, reference.lon, true);
      const siderealAscendant = norm360(
        tropicalAscendant(reference.date, reference.lat, reference.lon) - lahiriAyanamsa(reference.date),
      );
      const engineAscendant = ascendantLongitude(reference.date, reference.lat, reference.lon);

      assert.equal(chart.ascendant?.signName, reference.ascendantSign, `${reference.label} sign`);
      assert.ok(
        Math.abs((chart.ascendant?.degree ?? Number.NaN) - reference.ascendantDegree) < 0.02,
        `${reference.label} degree`,
      );
      assert.ok(Math.abs(siderealAscendant - engineAscendant) < 1e-8, `${reference.label} formula parity`);

      for (const [planet, house] of Object.entries(reference.houses)) {
        assert.equal(
          chart.planets.find((placement) => placement.planet === planet)?.house,
          house,
          `${reference.label} ${planet} house`,
        );
      }
    }
  });
});
