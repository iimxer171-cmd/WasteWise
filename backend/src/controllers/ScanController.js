import { AppError } from "../errors/AppError.js";
import { CatalogModel } from "../models/CatalogModel.js";

/** Scan module: POST /api/scan, POST /api/scan/confirm (signed in), GET /api/catalog */
export class ScanController {
  constructor({ scanService, walletService, catalogModel }) {
    this.scanService = scanService;
    this.walletService = walletService;
    this.catalogModel = catalogModel;
  }

  scan = async (req, res) => {
    const imageDataUrl = req.body?.imageDataUrl;
    if (typeof imageDataUrl !== "string" || !imageDataUrl.startsWith("data:image/")) {
      throw new AppError("Send the photo as imageDataUrl (data:image/...;base64,...).", 400);
    }
    const result = await this.scanService.scan(req.user.id, imageDataUrl);
    res.json({ ...result, state: this.walletService.getState(req.user.id) });
  };

  confirm = (req, res) => {
    const result = this.scanService.confirm(req.user.id, req.body?.scanId, req.body?.itemKey);
    res.json({ ...result, state: this.walletService.getState(req.user.id) });
  };

  catalog = (_req, res) => {
    res.json(this.catalogModel.findAll().map(CatalogModel.toDto));
  };
}
