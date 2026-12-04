import {API} from "./config.js";
async function get(path){const r=await fetch(API+path,{headers:{Accept:"application/json"},cache:"no-store"});if(!r.ok)throw new Error(`HTTP ${r.status} ${path}`);return r.json()}
export const health=()=>get("/health");
export const ready=()=>get("/ready");
export const latest=()=>get("/intentos/ultimos");
export const dashboard=id=>get(`/intentos/${encodeURIComponent(id)}/dashboard`);
