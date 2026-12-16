import mongoose from "mongoose";

const boardSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: [true, "Project is required."],
      unique: true,
    },

    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: [true, "Workspace is required."],
      index: true,
    },

    name: {
      type: String,
      required: [true, "Board name is required."],
      trim: true,
      minlength: [2, "Board name must contain at least 2 characters."],
      maxlength: [100, "Board name cannot exceed 100 characters."],
      default: "Project Board",
    },

    description: {
      type: String,
      trim: true,
      maxlength: [500, "Board description cannot exceed 500 characters."],
      default: "",
    },

    columns: [
      {
        name: {
          type: String,
          required: true,
          trim: true,
          minlength: 1,
          maxlength: 50,
        },

        order: {
          type: Number,
          required: true,
          min: 0,
        },

        color: {
          type: String,
          trim: true,
          default: "#64748b",
          maxlength: 20,
        },

        isDefault: {
          type: Boolean,
          default: false,
        },
      },
    ],

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Board creator is required."],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

boardSchema.index({ workspace: 1, createdAt: -1 });

const Board = mongoose.model("Board", boardSchema);

export default Board;
