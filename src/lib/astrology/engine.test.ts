import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Body, Ecliptic, EclipticGeoMoon, GeoVector, MakeTime, SunPosition } from "astronomy-engine";
import { computeChart, siderealLongitude } from "./engine";
import { tropicalLongitude } from "./positions";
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
});
