import { useEffect, useState } from "react";

/**
 * The visitor's clock, read once the component has mounted in the browser. Null until then.
 *
 * Most pages are built ahead of time, or rendered once and cached, so their HTML was made at another
 * moment than the one they are opened at. The first browser render has to repeat that HTML. If it
 * draws something else because the clock has moved on, React throws the page away and starts again
 * (hydration error #418). Null in both renders keeps them alike. Meanwhile, show something that is
 * true at any time and takes the same space.
 *
 * A fresh build opened straight away passes either way. `openPrebuilt` opens it at a later moment.
 */
export function useNowOnceMounted(): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
  }, []);
  return now;
}
