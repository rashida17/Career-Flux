
import multer from "multer";

export default function errorHandler(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File size must not exceed 5 MB."
        : err.code === "LIMIT_FILE_COUNT"
        ? "Only one evidence file is allowed."
        : err.message;

    return res.status(400).json({ message });
  }

  if (
    err.message ===
    "Only PDF, PNG, JPG and JPEG files are allowed."
  ) {
    return res.status(400).json({ message: err.message });
  }

  if (err.name === "ValidationError") {
    return res.status(400).json({
      message: Object.values(err.errors)[0].message,
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      message: "An account with this email already exists",
    });
  }

  console.error(err);

  res.status(500).json({
    message: "Something went wrong on the server",
  });
}
