-- Remove extended EXIF metadata columns from photos table
DROP INDEX IF EXISTS idx_photos_software;
DROP INDEX IF EXISTS idx_photos_color_space;
DROP INDEX IF EXISTS idx_photos_focal_length_35mm;

ALTER TABLE photos DROP COLUMN software;
ALTER TABLE photos DROP COLUMN color_space;
ALTER TABLE photos DROP COLUMN exposure_bias;
ALTER TABLE photos DROP COLUMN max_aperture;
ALTER TABLE photos DROP COLUMN subject_distance;
ALTER TABLE photos DROP COLUMN scene_capture_type;
ALTER TABLE photos DROP COLUMN gain_control;
ALTER TABLE photos DROP COLUMN contrast;
ALTER TABLE photos DROP COLUMN saturation;
ALTER TABLE photos DROP COLUMN sharpness;
ALTER TABLE photos DROP COLUMN digital_zoom_ratio;
ALTER TABLE photos DROP COLUMN focal_length_35mm;