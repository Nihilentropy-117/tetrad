import Match from "./Match.svelte";
import "@fontsource/cinzel/latin-600.css";
import "@fontsource/inter/latin-500.css";
import { mount } from "svelte";
import App from "./App.svelte";
import "./table.css";
import "./match.css";

import "./theatre.css";
mount(location.search === "?inspector" ? App : Match, { target: document.getElementById("app")! });
