const mongoose = require('mongoose');

// --- Section sub-schemas ---

const storySchema = new mongoose.Schema({
  type: { type: String, enum: ['story'], required: true },
  paragraphs: [{ type: String }]
}, { _id: false });

const keyFactsSchema = new mongoose.Schema({
  type: { type: String, enum: ['keyFacts'], required: true },
  facts: [{ type: String }]
}, { _id: false });

const characterSchema = new mongoose.Schema({
  type: { type: String, enum: ['character'], required: true },
  name: { type: String },
  description: { type: String },
  imageUrl: { type: String, default: '' }
}, { _id: false });

const quizQuestionSchema = new mongoose.Schema({
  question: { type: String, required: true },
  options: [{ type: String }],
  answerIndex: { type: Number, required: true }
}, { _id: false });

const quizSchema = new mongoose.Schema({
  type: { type: String, enum: ['quiz'], required: true },
  questions: [quizQuestionSchema]
}, { _id: false });

const lessonsSchema = new mongoose.Schema({
  type: { type: String, enum: ['lessons'], required: true },
  points: [{ type: String }]
}, { _id: false });

// --- Main Chapter schema ---

const chapterSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Chapter title is required'],
    trim: true
  },
  subtitle: {
    type: String,
    default: ''
  },
  category: {
    type: String,
    required: [true, 'Category slug is required'],
    lowercase: true
  },
  era: {
    type: String,
    default: ''
  },
  order: {
    type: Number,
    default: 0
  },
  releaseDate: {
    type: Date,
    default: Date.now
  },
  estimatedReadingTime: {
    type: Number, // in minutes
    default: 5
  },
  thumbnail: {
    type: String,
    default: ''
  },
  isPublished: {
    type: Boolean,
    default: true
  },
  sections: {
    type: [mongoose.Schema.Types.Mixed],
    required: [true, 'Sections are required']
  }
}, {
  timestamps: true
});

// Index for faster queries
chapterSchema.index({ category: 1, order: 1 });

module.exports = mongoose.model('Chapter', chapterSchema);