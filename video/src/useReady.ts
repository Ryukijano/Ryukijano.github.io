import { useEffect, useState } from "react";
import { cancelRender, useDelayRender } from "remotion";

/**
 * What `load` gives, once it is here. No frame is taken before that. The size
 * and length of a film are worked out on another page than its frames, so each
 * frame's page has to load what it draws for itself. `load` must be one function
 * for the life of the component.
 */
export const useReady = <T>(load: () => Promise<T>): T | null => {
  const { delayRender, continueRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Fetching the drawings"));
  const [ready, setReady] = useState<T | null>(null);
  useEffect(() => {
    load().then(setReady, cancelRender);
  }, [load]);
  useEffect(() => {
    if (ready) continueRender(handle);
  }, [ready, handle, continueRender]);
  return ready;
};
