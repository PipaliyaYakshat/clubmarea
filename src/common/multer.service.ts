import { diskStorage } from 'multer';
import { extname } from 'path';
import * as fs from 'fs';

const getUploadBasePath = (): string => {
  return process.env.UPLOAD_BASE_PATH || '/var/www/html/clubmarea';
};

const createUploadPath = (subPath: string): string => {
  const basePath = getUploadBasePath();
  const fullPath = `${basePath}/${subPath}`;

  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
  }

  return fullPath;
};

export const multerCategoryImageOptions = {
  storage: diskStorage({
    destination: (req, file, cb) => {
      const uploadPath = createUploadPath('');
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      const ext = extname(file.originalname);
      cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
    },
  }),
};

export const multerVideoOptions = {
  storage: diskStorage({
    destination: (req, file, cb) => {
      const uploadPath = createUploadPath('videos');
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      const ext = extname(file.originalname);
      cb(null, `video-${uniqueSuffix}${ext}`);
    },
  }),
};

export const multerPostImageOptions = {
  storage: diskStorage({
    destination: (req, file, cb) => {
      const uploadPath = createUploadPath('posts');
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      const ext = extname(file.originalname);
      cb(null, `postImage-${uniqueSuffix}${ext}`);
    },
  }),
};

export const multerEventImageOptions = {
  storage: diskStorage({
    destination: (req, file, cb) => {
      const uploadPath = createUploadPath('events');
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      const ext = extname(file.originalname);
      cb(null, `eventImage-${uniqueSuffix}${ext}`);
    },
  }),
};

export const multerProfileImageOptions = {
  storage: diskStorage({
    destination: (req, file, cb) => {
      const uploadPath = createUploadPath('profile');
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      const ext = extname(file.originalname);
      cb(null, `profileImage-${uniqueSuffix}${ext}`);
    },
  }),
};

export const multerProgressImageOptions = {
  storage: diskStorage({
    destination: (req, file, cb) => {
      const uploadPath = createUploadPath('progressImage');
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      const ext = extname(file.originalname);
      cb(null, `progressImage-${uniqueSuffix}${ext}`);
    },
  }),
};

export const multerSubcategoryImageOptions = {
  storage: diskStorage({
    destination: (req, file, cb) => {
      const uploadPath = createUploadPath('subcategories');
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      const ext = extname(file.originalname);
      cb(null, `subcategoryImage-${uniqueSuffix}${ext}`);
    },
  }),
};
