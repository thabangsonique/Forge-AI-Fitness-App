// Backend/src/routes/aiWorkoutRoutes.ts
import { Router } from "express";
import {
  discardDraftWorkout,
  generateWorkout,
  getWorkoutAiStatus,
  getWorkoutDraft,
  saveDraftWorkout,
} from "../controllers/aiWorkoutController";

const router = Router();

// Generates a workout draft (Custom or Insight-driven):
router.post("/workout/generate", generateWorkout);

// Saves the approved draft into user's workouts & calendar:
router.post("/workout/save-draft", saveDraftWorkout);

//discard draft workout.
router.post("/workout/discard-draft", discardDraftWorkout);

// Status check (e.g. "2 of 2 workout generations remaining"):
router.get("/workout/status", getWorkoutAiStatus);

router.get("/workout/draft/:draftId", getWorkoutDraft);

export default router;
