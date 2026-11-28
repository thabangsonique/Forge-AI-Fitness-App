//1.user create workout.(POST) - DONE
//2. user fetch workout by id(GET) - DONE
//3.user fetch all created workouts. - DONE
import { fromNodeHeaders } from "better-auth/node";
import { and, asc, eq, gte, lte, or, sql } from "drizzle-orm";
import { Request, Response } from "express";
import { db } from "../db";
import {
  exercises,
  scheduledWorkouts,
  workoutExercises,
  workoutSession,
  workouts,
} from "../db/schema";
import { transactionalDb } from "../db/transactional";
import { auth } from "../lib/auth";

//workouts grouping helper function.

//CREATING A WORKOUT
export const createWorkout = async (req: Request, res: Response) => {
  try {
    //verify if user is authenticated for the request.
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session || !session.user) {
      return res.status(401).json({ error: "Unauthorized- No token found" });
    }

    //if token found. grab data from the body.
    const { name, description, category, exercises, scheduledDate } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        error: "A valid workout name is required.",
      });
    }

    if (exercises !== undefined && !Array.isArray(exercises)) {
      return res.status(400).json({
        error: "Exercises must be an array.",
      });
    }

    const workoutExercisesList = exercises ?? [];

    if (
      workoutExercisesList.some(
        (ex: any) =>
          !ex ||
          typeof ex !== "object" ||
          ex.exerciseId === undefined ||
          ex.exerciseId === null
      )
    ) {
      return res.status(400).json({
        error: "Every exercise must have a valid exercise ID.",
      });
    }

    //verify if schedule date is a number.

    let date: Date | null = null;

    if (scheduledDate) {
      date = new Date(scheduledDate);

      if (isNaN(date.getTime())) {
        return res.status(400).json({
          error: "Invalid scheduled date.",
        });
      }
    }

    //create the workout.
    const newWorkout = await transactionalDb.transaction(async (tx) => {
      const [workout] = await tx
        .insert(workouts)
        .values({
          name: name.trim(),
          description: description || null,
          userId: session.user.id,
          category: category || null,
          isTemplate: false,
        })
        .returning();

      if (workoutExercisesList.length > 0) {
        const addedExercises = workoutExercisesList.map(
          (ex: any, index: number) => ({
            userId: session.user.id,

            workoutId: workout.id,
            exerciseId: ex.exerciseId,
            restSeconds: ex.restSeconds,
            sets: ex.sets,
            reps: ex.reps,
            position: index,
          })
        );

        //insert inside workoutexercises table.
        await tx.insert(workoutExercises).values(addedExercises);
      }

      // Insert scheduled workout
      if (date) {
        await tx.insert(scheduledWorkouts).values({
          workoutId: workout.id,
          userId: session.user.id,
          scheduledDate: date,
          createdAt: new Date(),
        });
      }

      return workout;
    });

    return res.status(200).json({ success: true, workout: newWorkout });
  } catch (error: any) {
    console.error("Server Failed to create workout", { error: error.message });
    return res.status(500).json({
      error: error.message,
    });
  }
};

//fetch workout by ID.
export const getWorkoutById = async (req: Request, res: Response) => {
  try {
    //check if user is authenticated.
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session || !session.user) {
      return res.status(401).json({ error: "Unauthorized-No token found" });
    }

    const { id } = req.params;
    //fetch the workout by ID
    const workout = await db.query.workouts.findFirst({
      where: eq(workouts.id, id as string),
    });

    if (!workout) {
      return res.status(404).json({ error: "Workout not found." });
    }

    return res.status(200).json({ success: true, workout });
  } catch (error: any) {
    console.error("Server failed to fetch workout by ID", error);

    return res.status(500).json({
      error: error.message,
    });
  }
};

//FETCH ALL THE WORKOUTS.
export const getAllWorkouts = async (req: Request, res: Response) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session || !session.user) {
      return res.status(400).json({ error: "Unauthorized- no token found" });
    }

    //fetch all the workouts.
    const allWorkouts = await db
      .select({
        // ----------------------------
        // Workout information
        // ----------------------------

        workoutId: workouts.id,
        workoutName: workouts.name,
        workoutDescription: workouts.description,
        workoutType: workouts.workoutType,
        workoutCategory: workouts.category,
        image: workouts.image,
        // ----------------------------
        // Exercise information
        // ----------------------------

        exerciseId: exercises.id,
        exerciseName: exercises.name,
        exerciseDescription: exercises.description,
        exerciseImage: exercises.image,
        muscle: exercises.muscle,
        equipment: exercises.equipment,
        difficulty: exercises.difficulty,
        forceType: exercises.forceType,
        mechanics: exercises.mechanics,
        exerciseCategory: exercises.category,

        // ----------------------------
        // Workout-exercise information
        // ----------------------------

        workoutExerciseId: workoutExercises.id,
        position: workoutExercises.position,
        sets: workoutExercises.sets,
        reps: workoutExercises.reps,
        restSeconds: workoutExercises.restSeconds,
      })
      .from(workouts)
      .leftJoin(workoutExercises, eq(workouts.id, workoutExercises.workoutId))
      .leftJoin(exercises, eq(workoutExercises.exerciseId, exercises.id))
      .where(
        or(
          eq(workouts.userId, session.user.id),
          eq(workouts.workoutType, "system")
        )
      )
      .orderBy(asc(workouts.id), asc(workoutExercises.position));

    const groupedWorkouts = allWorkouts.reduce(
      (acc, row) => {
        // --------------------------------------------------------
        // If this workout doesn't exist in the accumulator yet,
        // create it.
        // --------------------------------------------------------

        if (!acc[row.workoutId]) {
          acc[row.workoutId] = {
            id: row.workoutId,
            name: row.workoutName,
            description: row.workoutDescription,
            workoutType: row.workoutType,

            workoutCategory: row.workoutCategory,
            image: row.image,
            exercises: [],

            exerciseCount: 0,
            totalSets: 0,
          };
        }

        // --------------------------------------------------------
        // Add the current exercise to this workout
        // --------------------------------------------------------

        if (row.exerciseId) {
          acc[row.workoutId].exercises.push({
            id: row.exerciseId,
            workoutExerciseId: row.workoutExerciseId,

            name: row.exerciseName,
            description: row.exerciseDescription,
            muscle: row.muscle,
            equipment: row.equipment,
            difficulty: row.difficulty,
            forceType: row.forceType,
            mechanics: row.mechanics,
            exerciseCategory: row.exerciseCategory,
            image: row.exerciseImage,

            position: row.position,
            sets: row.sets,
            reps: row.reps,
            restSeconds: row.restSeconds,
          });

          // ------------------------------------------------------
          // Increase number of exercises
          // ------------------------------------------------------

          acc[row.workoutId].exerciseCount += 1;

          // ------------------------------------------------------
          // Add this exercise's sets to the workout's total sets
          // ------------------------------------------------------

          acc[row.workoutId].totalSets += row.sets ?? 0;
        }

        // Give the accumulator back to reduce()
        return acc;
      },

      // Initial accumulator
      {} as Record<string, any>
    );

    const formattedWorkouts = Object.values(groupedWorkouts);

    return res
      .status(200)
      .json({ success: true, allWorkouts: formattedWorkouts });
  } catch (error: any) {
    console.error("Server failed to fetch ALL workouts", error);

    return res.status(500).json({
      error: error.message,
    });
  }
};

//fetch all the scheduled workouts.
export const getScheduledWorkouts = async (req: Request, res: Response) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session || !session.user) {
      return res.status(401).json({ error: "Unauthorized- no token found." });
    }

    const userId = session.user.id;

    const fromParam =
      typeof req.query.from === "string" ? req.query.from : null;
    const toParam = typeof req.query.to === "string" ? req.query.to : null;

    //require both range params or neither.
    if ((fromParam && !toParam) || (!fromParam && toParam)) {
      return res
        .status(400)
        .json({ error: "Provide both 'from' and 'to', or neither." });
    }

    let rangeStart: Date;
    let rangeEnd: Date;

    if (fromParam && toParam) {
      rangeStart = new Date(fromParam);
      rangeEnd = new Date(toParam);

      if (
        Number.isNaN(rangeStart.getTime()) ||
        Number.isNaN(rangeEnd.getTime())
      ) {
        return res.status(400).json({ error: "Invalid from/to date." });
      }

      if (rangeStart > rangeEnd) {
        return res.status(400).json({ error: "'from' must be before 'to'." });
      }
    } else {
      //keep original behaviour for the home screen (current week).
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      //identify sunday of the week.
      rangeStart = new Date(today);
      rangeStart.setDate(today.getDate() - today.getDay());

      //identify saturday of the week.
      rangeEnd = new Date(rangeStart);
      rangeEnd.setDate(rangeEnd.getDate() + 6);
      rangeEnd.setHours(23, 59, 59, 999);
    }

    const scheduled = await db.query.scheduledWorkouts.findMany({
      where: and(
        eq(scheduledWorkouts.userId, userId),
        gte(scheduledWorkouts.scheduledDate, rangeStart),
        lte(scheduledWorkouts.scheduledDate, rangeEnd)
      ),
      orderBy: (scheduledWorkouts, { asc }) => [
        asc(scheduledWorkouts.scheduledDate),
      ],
    });

    const formated = scheduled.map((sw) => ({
      workoutId: sw.workoutId,
      scheduledDate: sw.scheduledDate,
    }));

    return res.status(200).json({ success: true, scheduledWorkouts: formated });
  } catch (error: any) {
    console.error("Server failed to fetch scheduled workouts", error);
    return res.status(500).json({ error: error.message });
  }
};

export const getWorkoutsBySearch = async (req: Request, res: Response) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session || !session.user) {
      return res.status(401).json({ error: "Unauthorized-no token found" });
    }

    //grab saerch name.
    const { name } = req.query;

    if (!name || typeof name !== "string") {
      return res.status(400).json({ error: "Search name is required" });
    }

    //convert name to lowercase.
    const searchTerm = name.trim().toLowerCase();

    const searchResults = await db
      .select({
        workoutId: workouts.id,
        workoutName: workouts.name,
        workoutDescription: workouts.description,

        position: workoutExercises.position,
        rest: workoutExercises.restSeconds,
        sets: workoutExercises.sets,
        reps: workoutExercises.reps,

        exerciseId: exercises.id,
        exerciseName: exercises.name,
        exerciseDescription: exercises.description,
        exerciseImage: exercises.image,
        muscle: exercises.muscle,
        equipment: exercises.equipment,
        difficulty: exercises.difficulty,
        mechanics: exercises.mechanics,
        category: exercises.category,
      })
      .from(workouts)
      .innerJoin(workoutExercises, eq(workouts.id, workoutExercises.workoutId))
      .innerJoin(exercises, eq(workoutExercises.exerciseId, exercises.id))
      .where(
        and(
          or(
            eq(workouts.userId, session.user.id),
            eq(workouts.workoutType, "system")
          ),

          sql`${workouts.name} ILIKE ${`%${searchTerm}%`}`
        )
      )
      .orderBy(asc(workouts.name), asc(workoutExercises.position));

    //group workouts, sets & exercises.
    const groupedWorkouts = searchResults.reduce(
      (acc, row) => {
        if (!acc[row.workoutId]) {
          //create the workout object.
          acc[row.workoutId] = {
            id: row.workoutId,
            name: row.workoutName,
            description: row.workoutDescription,
            exercises: [],
            exerciseCount: 0,
            totalSets: 0,
          };
        }

        //add exercises Record if workout already exists.
        acc[row.workoutId].exercises.push({
          id: row.exerciseId,
          name: row.exerciseName,
          description: row.exerciseDescription,
          muscle: row.muscle,
          equipment: row.equipment,
          difficulty: row.difficulty,
          mechanics: row.mechanics,
          category: row.category,
          image: row.exerciseImage,
        });

        acc[row.workoutId].exerciseCount += 1;
        acc[row.workoutId].totalSets += row.sets;

        return acc;
      },
      {} as Record<string, any>
    );

    const formattedWorkouts = Object.values(groupedWorkouts);

    return res
      .status(200)
      .json({ success: true, searchResults: formattedWorkouts });
  } catch (error: any) {
    console.error("Error searching workouts:", error);
    return res.status(500).json({ error: error.message });
  }
};

//UPDATE A USER'S WORKOUT.
export const updateWorkout = async (req: Request, res: Response) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session || !session.user) {
      return res.status(401).json({ error: "Unauthorized-no token found" });
    }

    const { id } = req.params;
    const {
      name,
      description,
      category,
      exercises: workoutExerciseList,
    } = req.body;

    if (!name || typeof name !== "string") {
      return res.status(400).json({ error: "Name is required" });
    }

    const existingWorkout = await db.query.workouts.findFirst({
      where: eq(workouts.id, id as string),
    });

    if (!existingWorkout) {
      return res.status(404).json({ error: "Workout not found." });
    }

    if (
      existingWorkout.workoutType === "system" ||
      existingWorkout.userId !== session.user.id
    ) {
      return res.status(403).json({ error: "You cannot edit this workout." });
    }

    const updatedWorkout = await (async () => {
      const rows =
        Array.isArray(workoutExerciseList) && workoutExerciseList.length > 0
          ? workoutExerciseList.map((ex: any, index: number) => ({
              userId: session.user.id,
              workoutId: id as string,
              exerciseId: ex.exerciseId,
              restSeconds: Number(ex.restSeconds) || 60,
              sets: Number(ex.sets) || 3,
              reps: Number(ex.reps) || 10,
              position: index,
            }))
          : [];

      const [updatedRows] = await db.batch([
        db
          .update(workouts)
          .set({
            name,
            description: description || null,
            category: category || null,
          })
          .where(eq(workouts.id, id as string))
          .returning(),
        db
          .delete(workoutExercises)
          .where(eq(workoutExercises.workoutId, id as string)),
        ...(rows.length > 0 ? [db.insert(workoutExercises).values(rows)] : []),
      ]);

      return updatedRows[0];
    })();

    return res.status(200).json({ success: true, workout: updatedWorkout });
  } catch (error: any) {
    console.error("Server failed to update workout", error);
    return res.status(500).json({ error: error.message });
  }
};

//DELETE A USER'S WORKOUT.
export const deleteWorkout = async (req: Request, res: Response) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session || !session.user) {
      return res.status(401).json({ error: "Unauthorized-no token found" });
    }

    const { id } = req.params;

    const existingWorkout = await db.query.workouts.findFirst({
      where: eq(workouts.id, id as string),
    });

    if (!existingWorkout) {
      return res.status(404).json({ error: "Workout not found." });
    }

    if (
      existingWorkout.workoutType === "system" ||
      existingWorkout.userId !== session.user.id
    ) {
      return res.status(403).json({ error: "You cannot delete this workout." });
    }

    //preserve completed session history.
    const completedSession = await db.query.workoutSession.findFirst({
      where: eq(workoutSession.workoutId, id as string),
    });

    if (completedSession) {
      return res.status(409).json({
        error:
          "This workout has completed sessions and cannot be deleted. Your history would be lost.",
      });
    }

    await db.batch([
      db
        .delete(scheduledWorkouts)
        .where(eq(scheduledWorkouts.workoutId, id as string)),
      db
        .delete(workoutExercises)
        .where(eq(workoutExercises.workoutId, id as string)),
      db.delete(workouts).where(eq(workouts.id, id as string)),
    ]);

    return res.status(200).json({ success: true });
  } catch (error: any) {
    console.error("Server failed to delete workout", error);
    return res.status(500).json({ error: error.message });
  }
};
