import type { Rasa } from "@/types/content";
/** Pigments follow the colours the Natyashastra gives each rasa; only values are tuned for legibility. */
export interface RasaDef { id: Rasa; name: string; deva: string; meaning: string; cloth: string; shade: string; ink: string; line: string }
export const RASAS: RasaDef[] = [
  { id: "shringara", name: "Shringara", deva: "शृङ्गार", meaning: "Love", cloth: "#1C6B4E", shade: "#0A2C20", ink: "#FFF6E2", line: "Dressed up, and dressed for each other." },
  { id: "hasya", name: "Hasya", deva: "हास्य", meaning: "Joy", cloth: "#F5EBD7", shade: "#DCC49C", ink: "#2A1218", line: "The laugh that starts in the third row and takes the hall." },
  { id: "karuna", name: "Karuna", deva: "करुण", meaning: "Compassion", cloth: "#585F6E", shade: "#262A36", ink: "#FFF6E2", line: "Someone will show you where to go." },
  { id: "raudra", name: "Raudra", deva: "रौद्र", meaning: "Anger", cloth: "#A8121E", shade: "#3D0409", ink: "#FFF6E2", line: "Two crews, one floor, nobody backing down." },
  { id: "veera", name: "Veera", deva: "वीर", meaning: "Courage", cloth: "#E39A24", shade: "#C97C14", ink: "#2A1206", line: "The walk from the bench to the line." },
  { id: "bhayanaka", name: "Bhayanaka", deva: "भयानक", meaning: "Fear", cloth: "#1C1A2B", shade: "#050409", ink: "#F3ECFF", line: "The minute before your name is called." },
  { id: "bibhatsa", name: "Bibhatsa", deva: "बीभत्स", meaning: "Disgust", cloth: "#23428C", shade: "#0B1740", ink: "#FFF6E2", line: "Mud, sweat and grease paint. The part the posters leave out." },
  { id: "adbhuta", name: "Adbhuta", deva: "अद्भुत", meaning: "Wonder", cloth: "#F0C12B", shade: "#D39A17", ink: "#2A1206", line: "The lights go down. Everyone breathes in." },
  { id: "shanta", name: "Shanta", deva: "शान्त", meaning: "Peace", cloth: "#D9DBEA", shade: "#B3B6D2", ink: "#1C1A33", line: "Four in the morning, tea, and the whole campus finally quiet." },
];
export const rasa = (id: Rasa) => RASAS.find((r) => r.id === id)!;
