"use client";
import { useState, useEffect } from "react";

type Season = "Spring" | "Summer" | "Fall" | "Winter";

// Function to determine the current season based on date
function calculateSeason(date: Date): Season {
  // Get month and day (0-based: 0 = January, 11 = December)
  const month = date.getMonth();
  const day = date.getDate();

  // Northern hemisphere seasons (approximate dates)
  if (
    (month === 2 && day >= 20) ||
    month === 3 ||
    month === 4 ||
    (month === 5 && day < 21)
  ) {
    return "Spring";
  }

  if (
    (month === 5 && day >= 21) ||
    month === 6 ||
    month === 7 ||
    (month === 8 && day < 22)
  ) {
    return "Summer";
  }

  if (
    (month === 8 && day >= 22) ||
    month === 9 ||
    month === 10 ||
    (month === 11 && day < 21)
  ) {
    return "Fall";
  }

  return "Winter";
}

/**
 * Hook to get the current season
 * @returns The current season (Spring, Summer, Fall, Winter), or null until the
 * component has mounted: a prebuilt page can be opened in a later season.
 */
export function useCurrentSeason(): Season | null {
  const [season, setSeason] = useState<Season | null>(null);

  useEffect(() => {
    const update = (): void => setSeason(calculateSeason(new Date()));
    update();
    // Update once per day
    const intervalId = setInterval(update, 86400000); // 24 hours in milliseconds

    return () => clearInterval(intervalId);
  }, []);

  return season;
}

export default useCurrentSeason;
