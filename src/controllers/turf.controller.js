import Turf from "../models/Turf.js";
import Booking, { ACTIVE_STATUSES } from "../models/Booking.js";
import AppError from "../utils/AppError.js";
import { turfQuerySchema } from "../validations/turf.validation.js";
import { nowInDhaka } from "../utils/time.js";

export const PAGE_SIZE = 6;

const sortOptions = {
  rating: { rating: -1 },
  "price-asc": { pricePerHour: 1 },
  "price-desc": { pricePerHour: -1 },
  name: { name: 1 },
};

// "Mirpur (Sec-2)" -> safe to use inside a RegExp
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/turfs?search=&category=&area=&sort=&page=
// Search, filter, sort and pagination all happen in MongoDB, not in the browser.
export async function getTurfs(req, res) {
  const { search, category, area, sort, page } = turfQuerySchema.parse(req.query);

  const filter = {};
  if (search) {
    const text = new RegExp(escapeRegex(search), "i"); // "i" = ignore upper/lower case
    filter.$or = [{ name: text }, { area: text }];
  }
  if (category) filter.category = category;
  if (area) filter.area = area;

  const total = await Turf.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const turfs = await Turf.find(filter)
    .sort({ ...sortOptions[sort], _id: 1 }) // _id keeps the order stable between pages
    .skip((currentPage - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE);

  res.json({ turfs, total, page: currentPage, totalPages });
}

// GET /api/turfs/areas  -> ["Badda", "Banani", ...] for the area filter
export async function getAreas(req, res) {
  const areas = await Turf.distinct("area");
  res.json({ areas: areas.sort() });
}

// GET /api/turfs/:id
export async function getTurf(req, res) {
  const turf = await Turf.findById(req.params.id);
  if (!turf) throw new AppError(404, "Turf not found");
  res.json({ turf });
}

// GET /api/turfs/:id/booked-slots  -> taken slots from today on, for the slot picker
export async function getBookedSlots(req, res) {
  const { today } = nowInDhaka();
  const slots = await Booking.find({
    turfId: req.params.id,
    status: { $in: ACTIVE_STATUSES },
    date: { $gte: today },
  }).select("date startHour -_id");
  res.json({ slots });
}

// ---------- Owner ----------

// Ownership check: the turf must exist AND belong to the logged-in owner
async function findOwnTurf(turfId, ownerId) {
  const turf = await Turf.findById(turfId);
  if (!turf) throw new AppError(404, "Turf not found");
  if (!turf.ownerId.equals(ownerId)) throw new AppError(403, "You can only change your own turfs");
  return turf;
}

// GET /api/turfs/mine
export async function getMyTurfs(req, res) {
  const turfs = await Turf.find({ ownerId: req.user._id }).sort({ createdAt: -1 });
  res.json({ turfs });
}

// GET /api/turfs/mine/:id  (for the edit form)
export async function getMyTurf(req, res) {
  res.json({ turf: await findOwnTurf(req.params.id, req.user._id) });
}

// POST /api/turfs
export async function createTurf(req, res) {
  // ownerId comes from the token, never from the form
  const turf = await Turf.create({ ...req.body, ownerId: req.user._id });
  res.status(201).json({ turf });
}

// PUT /api/turfs/:id
export async function updateTurf(req, res) {
  const turf = await findOwnTurf(req.params.id, req.user._id);
  turf.set(req.body); // validated fields only: ownerId and rating can't be changed
  await turf.save();
  res.json({ turf });
}

// DELETE /api/turfs/:id
// Business rule: a turf with paid or approved bookings can't be deleted,
// because players have already paid for those slots.
export async function deleteTurf(req, res) {
  const turf = await findOwnTurf(req.params.id, req.user._id);
  const active = await Booking.exists({ turfId: turf._id, status: { $in: ["paid", "approved"] } });
  if (active) throw new AppError(409, "This turf has paid or approved bookings. Finish or cancel them first.");
  await turf.deleteOne();
  res.json({ message: "Turf deleted" });
}
