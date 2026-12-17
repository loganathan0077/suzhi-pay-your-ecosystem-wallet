const ApiError = require("../utils/ApiError");
const { verifyFirebaseIdToken } = require("../config/firebase");

const firebaseAuthMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next(new ApiError(401, "Unauthorized: Missing Firebase ID token"));
    }

    const idToken = authHeader.split(" ")[1];
    if (!idToken) {
      return next(new ApiError(401, "Unauthorized: Missing Firebase ID token"));
    }

    const decoded = await verifyFirebaseIdToken(idToken);
    req.firebaseUser = {
      uid: decoded.uid,
      phoneNumber: decoded.phone_number || null,
      email: decoded.email || null,
      signInProvider: decoded.firebase?.sign_in_provider || null,
    };

    next();
  } catch (error) {
    return next(new ApiError(401, "Unauthorized: Invalid or expired Firebase token"));
  }
};

module.exports = firebaseAuthMiddleware;
