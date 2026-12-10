import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getHistoricalClimateForPunkts } from "@/lib/climate/historical";
import { getWeatherAlarmsPayload } from "@/lib/weather/alarms-api";
import {
  getHourlyForecast,
  getLocationPoints,
  mergeForecastLocation,
} from "@/lib/weather/fetch";
import { isValidLocationId } from "@/lib/weather/locations";
import { searchLocations } from "@/lib/mcp/search-locations";

function textResult(payload: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(payload, null, 2) }],
  };
}

function textError(message: string) {
  return {
    content: [{ type: "text" as const, text: message }],
    isError: true,
  };
}

export function registerMcpTools(server: McpServer) {
  server.tool(
    "list_locations",
    "List all Latvian weather forecast locations with current temperature and coordinates.",
    {},
    async () => {
      try {
        const locations = await getLocationPoints();
        return textResult(
          locations.map(({ id, name, region, lat, lon, temperature, iconCode }) => ({
            id,
            name,
            region,
            lat,
            lon,
            temperature,
            iconCode,
          })),
        );
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to fetch location data";
        return textError(message);
      }
    },
  );

  server.tool(
    "search_location",
    "Search forecast locations by city or region name (Latvian names, accent-insensitive).",
    { query: z.string().min(1) },
    async ({ query }) => {
      try {
        const locations = await getLocationPoints();
        return textResult(searchLocations(locations, query));
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to search locations";
        return textError(message);
      }
    },
  );

  server.tool(
    "get_forecast",
    'Get hourly weather forecast for a location. Use punkts ID (e.g. "P269" for Rīga). Dates in response are ISO 8601 strings. In each hour, snow is snowfall during that hour (cm) and snowCoverCm is snow depth on the ground (cm); never add snowCoverCm up across hours.',
    { punkts: z.string() },
    async ({ punkts }) => {
      if (!isValidLocationId(punkts)) {
        return textError(
          `Invalid location ID "${punkts}". Use list_locations or search_location to find a valid punkts ID.`,
        );
      }

      try {
        const [data, locations] = await Promise.all([
          getHourlyForecast(punkts),
          getLocationPoints(),
        ]);
        return textResult(mergeForecastLocation(data, locations));
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to fetch weather data";
        return textError(message);
      }
    },
  );

  server.tool(
    "get_historical_climate",
    'Compare the last complete month at a location with climate normals (temp/precip) and wind baseline. Use punkts ID (e.g. "P269" for Rīga). Values come from the LVĢMC hourly station archive nearest the forecast point.',
    { punkts: z.string() },
    async ({ punkts }) => {
      if (!isValidLocationId(punkts)) {
        return textError(
          `Invalid location ID "${punkts}". Use list_locations or search_location to find a valid punkts ID.`,
        );
      }

      try {
        const data = await getHistoricalClimateForPunkts(punkts);
        if (!data) {
          return textError(
            `Historical climate data is unavailable for "${punkts}".`,
          );
        }
        return textResult(data);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Failed to fetch historical climate data";
        return textError(message);
      }
    },
  );

  server.tool(
    "get_weather_alarms",
    "List active LVĢMC weather alarms/warnings. Optionally filter by punkts ID so only alarms whose polygon covers that forecast point are returned. Responses include Latvian and English text.",
    {
      punkts: z.string().optional(),
      includeGeometry: z.boolean().optional(),
    },
    async ({ punkts, includeGeometry }) => {
      const locationId =
        typeof punkts === "string" && punkts.trim() !== ""
          ? punkts.trim()
          : undefined;

      if (locationId != null && !isValidLocationId(locationId)) {
        return textError(
          `Invalid location ID "${locationId}". Use list_locations or search_location to find a valid punkts ID.`,
        );
      }

      try {
        const data = await getWeatherAlarmsPayload({
          punkts: locationId,
          includeGeometry: includeGeometry ?? false,
        });
        return textResult(data);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Failed to fetch weather alarms";
        return textError(message);
      }
    },
  );
}
