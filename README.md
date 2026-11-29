# RecipEase

## 1. Overview
RecipEase is an AI-powered, hardware-independent smart kitchen assistant mobile application that transforms smartphones and tablets into an interactive culinary workspace[cite: 5, 9]. It enables users to discover and import global recipes across any language, filter meals by dietary and kitchen equipment constraints, scan pantry ingredients via computer vision, brainstorm custom menus with an AI Sous-Chef, dynamically scale portions, substitute missing ingredients, and cook hands-free using voice and gesture controls[cite: 5, 9, 41]. This project is developed for the Mobile Application Development final project.

## 2. Tech Stack & Architecture
* **Framework:** React Native (Expo SDK 58 / `expo@latest`)
* **Runtime:** React 19.3.0 & React Native 0.88.1
* **Language:** JavaScript / ES6+
* **Navigation:** React Navigation v7 (`@react-navigation/native`, `@react-navigation/native-stack`)
* **State Management:** React Context API (`RecipeContext`) & Hooks (`useState`, `useMemo`, `useContext`)
* **AI & Vision Engine:** Google Gemini API (`gemini-2.5-flash`) for multimodal pantry ingredient recognition, conversational AI Sous-Chef, multi-language recipe translation, and automated dietary/equipment classification
* **Universal Recipe Ingestion Service:** Python (`FastAPI` + `recipe-scrapers` + `extruct` JSON-LD parser) or Node.js (`Express` + `Schema.org/Recipe` parser) with LLM fallback normalization for unstructured global recipe URLs
* **Hands-Free Control Modules:** Native Speech Recognition / Expo Speech for bilingual voice commands and camera-based hand gesture detection with a `1500ms` debounce cooldown
* **Tunneling:** `@expo/ngrok` for cross-network mobile development
* **Platforms:** Android, iOS, and Web

## 3. Key Features
* **Universal Multi-Language Recipe Aggregation:** Imports and normalizes recipes from any global URL or culinary source across all languages using `Schema.org/Recipe` (`JSON-LD`) extraction and LLM translation, eliminating single-API limitations.
* **Granular Dietary & Equipment Filtering:** Multi-dimensional search and filtering across dietary/cultural tags (`Vegan`, `Vegetarian`, `Halal`, `Gluten-Free`, `Dairy-Free`, `Keto`, `Low-Carb`, `Nut-Free`) and equipment/cooking method tags (`No-Oven`, `No-Stove`, `One-Pot`, `Air-Fryer`, `No-Cook`, `Under 15 Mins`).
* **AI Computer Vision Pantry Scanner:** Captures or uploads photos of available pantry and fridge ingredients, using Multimodal AI Vision to identify each individual item in structured JSON format and match them with zero-waste recipes[cite: 4, 5].
* **Interactive AI Sous-Chef Chat:** Conversational culinary assistant that answers open-ended cooking and meal-planning prompts (e.g., ingredient-based ideas or multi-guest menu planning) and outputs actionable recipe cards ready to save, scale, or cook.
* **Hands-Free Voice & Gesture Cooking Assistant:** Step-by-step guided cooking mode supporting bilingual voice triggers (*"geç"*, *"sıradaki"*, *"sonraki"*, *"geri"*, *"next"*, *"back"*, *"adımı oku"*, *"read step"*) and touchless front-camera hand gestures so users can navigate steps without touching the screen[cite: 5, 9, 41].
* **Culinary Stage Visualizer:** Illustrates every preparation step with stage imagery, stage badges (e.g., *Kneading & Rolling*, *Sautéing*, *Oven Baking*), and Pro-Chef culinary tips.
* **Dynamic Portion Scaling & Nutritional Calculation:** Automatically recalculates ingredient quantities, ratios, and per-serving calorie/macronutrient values when adjusting serving sizes (`-` / `+`)[cite: 5, 9, 41].
* **Interactive Smart Substitutions:** One-tap smart alternative recommendations for missing ingredients (e.g., Greek yogurt for heavy cream, tamari for soy sauce, maple syrup for honey) with instant revert support[cite: 41].
* **Universal Unit Localization:** Real-time conversion and interactive toggle between Metric (`g`, `ml`, `kg`, `°C`) and Imperial (`oz`, `lbs`, `cups`, `°F`) measurement systems across all screens[cite: 4, 5, 41].
* **Favorites System:** Saves and manages favorite recipes with one-tap heart toggles[cite: 41].

## 4. UI Screens
1. **Home Screen:** Greeting, live bilingual search bar, cuisine category tabs, multi-select dietary and equipment filter chips (`Vegan`, `Halal`, `Gluten-Free`, `No-Oven`, `No-Stove`, etc.), featured recipe cards, and favorite toggles.
2. **Recipe Detail Screen:** Hero image, dietary and equipment badges, interactive portion selector, dynamic calorie/macro counter, smart substitution triggers, dynamic measurement units, and step-by-step checklist with Hands-Free Voice & Gesture Cooking Mode.
3. **AI Scan Screen:** Camera capture and gallery upload powered by Multimodal Vision AI, editable detected ingredient tags, and ranked matching recipes.
4. **AI Sous-Chef Chat Screen:** Conversational assistant for ingredient-based recipe discovery, guest menu planning, and one-tap recipe card integration.
5. **Favorites Screen:** Saved recipes list with empty state and direct navigation to recipe details.
6. **Profile Screen:** User profile details, interactive Metric/Imperial system switch, language preferences, and default dietary filters[cite: 41].

## 5. Unified Recipe Data Schema
All local, scraped, API-fetched, and AI-generated recipes normalize into the following `RecipeContext` JSON contract:

```json
{
  "id": "uuid",
  "title": "String",
  "cuisine": "Turkish | Italian | Asian | Global",
  "source_language": "tr | en | it | fr | ...",
  "prep_time_minutes": 30,
  "cook_time_minutes": 20,
  "base_servings": 4,
  "tags": {
    "dietary": ["halal", "gluten-free"],
    "equipment": ["no-oven", "one-pot"]
  },
  "nutrition_per_serving": {
    "calories": 350,
    "protein_g": 24,
    "carbs_g": 40,
    "fat_g": 10
  },
  "ingredients": [
    {
      "name": "Ground Beef",
      "amount": 500,
      "unit": "g",
      "category": "meat",
      "substitute": {
        "name": "Lentils",
        "ratio": 1.0
      }
    }
  ],
  "steps": [
    {
      "step_number": 1,
      "stage": "Sautéing",
      "instruction": "Heat olive oil in a large pot over medium heat.",
      "chef_tip": "Do not overheat the oil to preserve flavor.",
      "timer_seconds": 120
    }
  ]
}
```
## 6. Setup & Run Instructions
1. Clone the repository: 
   ```bash
   git clone https://github.com/DilaraMUMCU/RecipEase.git
   ```
2. Navigate to the project directory:
   ```bash
   cd RecipEase/RecipEase
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the development server:
   - **For Mobile (Expo Go on different Wi-Fi / networks):**
     ```bash
     npx expo start --tunnel ngrok -c
     # or simply:
     npm run tunnel
     ```
   - **For Mobile (same Wi-Fi network):**
     ```bash
     npx expo start -c
     ```
   - **For Web Browser:**
     ```bash
     npm run web
     ```
5. Scan the QR code with the **Expo Go** app on your physical device, or run on an emulator/browser.
