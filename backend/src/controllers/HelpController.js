import { AppError } from "../errors/AppError.js";
import { HELP_CATEGORIES } from "../models/HelpArticleModel.js";

/** Help Center module: GET /api/help (topics + article list), GET /api/help/:slug (one article). Public. */
export class HelpController {
  constructor({ helpArticleModel }) {
    this.helpArticleModel = helpArticleModel;
  }

  index = (_req, res) => {
    res.json({ categories: HELP_CATEGORIES, articles: this.helpArticleModel.list() });
  };

  article = (req, res) => {
    const article = this.helpArticleModel.findBySlug(req.params.slug);
    if (!article) throw new AppError("Article not found.", 404);
    const category = HELP_CATEGORIES.find((c) => c.key === article.category) ?? null;
    res.json({ ...article, categoryTitle: category?.title ?? "", related: this.helpArticleModel.related(article.slug, article.category) });
  };
}
