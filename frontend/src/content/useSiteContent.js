import { useEffect, useState } from "react";
import api from "../utils/serviceAPI";
import SITE_CONTENT_DEFAULTS from "./siteContentDefaults.js";

const cacheKey = (key) => `siteContent:${key}`;

const readCache = (key) => {
  try {
    const items = JSON.parse(localStorage.getItem(cacheKey(key)) || "null");
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
};

/* Applies admin overrides ({ index, fields }) to the built-in items. The
   stored `image` field maps onto whichever property the page reads. */
export const mergeSiteContent = (defaults, overrides, imageField) =>
  defaults.map((item, index) => {
    const fields = overrides.find((o) => o.index === index)?.fields;
    if (!fields) return item;
    const { image, ...rest } = fields;
    return { ...item, ...rest, ...(image ? { [imageField]: image } : {}) };
  });

/* Built-in content renders immediately; admin overrides apply once the API
   answers. The last answer is cached so repeat visitors see the current
   version straight away. If the API is unreachable the defaults stay. */
const useSiteContent = (key, imageField) => {
  const [overrides, setOverrides] = useState(() => readCache(key));

  useEffect(() => {
    let active = true;
    api
      .get(`/api/content/${key}`)
      .then(({ data }) => {
        if (!active || !Array.isArray(data?.items)) return;
        setOverrides(data.items);
        try {
          localStorage.setItem(cacheKey(key), JSON.stringify(data.items));
        } catch {
          /* storage full or blocked: the live answer still applies */
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [key]);

  return mergeSiteContent(SITE_CONTENT_DEFAULTS[key], overrides, imageField);
};

export default useSiteContent;
