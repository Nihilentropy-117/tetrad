import "@fontsource/cinzel/latin-600.css";
import "@fontsource/inter/latin-500.css";
import { mount } from "svelte";
import App from "./App.svelte";
import "./table.css";

mount(App, { target: document.getElementById("app")! });
