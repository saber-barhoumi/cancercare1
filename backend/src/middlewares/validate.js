export const validate = (schema) => (req, res, next) => {
  const parsed = schema.safeParse({ body: req.body, params: req.params, query: req.query });
  if (!parsed.success) {
    return res.status(422).json({ message: 'Données invalides', details: parsed.error.flatten() });
  }
  req.validated = parsed.data;
  next();
};

