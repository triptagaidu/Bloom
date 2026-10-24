// Makes documents leave the server in the shape the frontend expects:
// "_id" becomes "id", and private/internal fields are removed.
module.exports = function applyCleanJSON(schema) {
  schema.set("toJSON", {
    versionKey: false,
    transform(doc, ret) {
      ret.id = ret._id.toString();
      delete ret._id;
      delete ret.user;
      delete ret.passwordHash;
      return ret;
    },
  });
};
