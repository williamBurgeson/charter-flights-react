import type { Territory } from "../../models/territory.model";
import { makeGenericAccessorHook } from "./makeGenericAccessorHook";

export const useTerritories = makeGenericAccessorHook<Territory, ['code', 'name'], ['parentTerritory', 'continents']>('territories.json',
  { uniqueKeys: ["code", "name"], nonUniqueKeys: ["parentTerritory", "continents"] }
);
