import { Router } from "express";
import * as turf from "../controllers/turf.controller.js";
import { verifyRole, verifyToken } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { turfSchema } from "../validations/turf.validation.js";

const router = Router();
const owner = [verifyToken, verifyRole("owner")];

// Public
router.get("/", turf.getTurfs);
router.get("/areas", turf.getAreas);

// Owner only. "/mine" must come before "/:id", or Express would treat "mine" as an id.
router.get("/mine", owner, turf.getMyTurfs);
router.get("/mine/:id", owner, turf.getMyTurf);
router.post("/", owner, validate(turfSchema), turf.createTurf);
router.put("/:id", owner, validate(turfSchema), turf.updateTurf);
router.delete("/:id", owner, turf.deleteTurf);

// Public
router.get("/:id", turf.getTurf);
router.get("/:id/booked-slots", turf.getBookedSlots);

export default router;
