import cv2
import numpy as np
import os
import logging

# Configure logging for production tracing
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class MedicalImageProcessor:
    """
    High-precision medical image preprocessing pipeline for MRI, CT, and X-ray.
    Designed for integration into AI diagnostic systems.
    """
    
    def __init__(self, target_size=(512, 512)):
        self.target_size = target_size
        self.clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))

    def load_image(self, image_path):
        """Loads an image safely and converts to grayscale."""
        if not os.path.exists(image_path):
            raise FileNotFoundError(f"Image not found at: {image_path}")
            
        # Load using OpenCV
        img = cv2.imread(image_path)
        if img is None:
            raise ValueError(f"Failed to decode image at: {image_path}")
            
        # Convert to grayscale (essential for radiology)
        if len(img.shape) == 3:
            img = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            
        return img

    def resize_normalization(self, image):
        """Resizes image to target dimensions using cubic interpolation for quality."""
        return cv2.resize(image, self.target_size, interpolation=cv2.INTER_CUBIC)

    def noise_reduction(self, image, method='gaussian'):
        """Applies noise reduction while preserving edges."""
        if method == 'gaussian':
            return cv2.GaussianBlur(image, (3, 3), 0)
        elif method == 'median':
            return cv2.medianBlur(image, 3)
        return image

    def contrast_enhancement(self, image):
        """Applies CLAHE for local contrast improvement (vital for MRI/CT)."""
        return self.clahe.apply(image)

    def intensity_normalization(self, image):
        """Normalizes pixel values to range [0.0, 1.0]."""
        return image.astype(np.float32) / 255.0

    def detect_medical_likelihood(self, image):
        """
        Bonus: Heuristic to detect if image is likely medical imaging.
        Checks for high frequency of black background and grayscale distribution.
        """
        # Calculate histogram
        hist = cv2.calcHist([image], [0], None, [256], [0, 256])
        
        # In radiology (MRI/CT), background (black) is usually > 30% of pixels
        black_pixels = hist[0] / np.sum(hist)
        
        # Check standard deviation (medical images have specific texture profiles)
        std_dev = np.std(image)
        
        is_medical = black_pixels > 0.25 and std_dev > 40
        return bool(is_medical), float(black_pixels)

    def enhance_radiology_contrast(self, image):
        """Bonus: Specifically enhances edges and contrast for radiology slices."""
        # Unsharp masking to sharpen details
        gaussian = cv2.GaussianBlur(image, (0, 0), 2.0)
        sharpened = cv2.addWeighted(image, 1.5, gaussian, -0.5, 0)
        return sharpened

    def get_canny_edges(self, image):
        """Optional: Extracts Canny edges for structural analysis."""
        # Auto-Canny thresholding
        v = np.median(image)
        lower = int(max(0, (1.0 - 0.33) * v))
        upper = int(min(255, (1.0 + 0.33) * v))
        return cv2.Canny(image, lower, upper)

    def process_pipeline(self, image_path, enhance_radiology=True):
        """
        Full Production Pipeline Execution.
        Returns: Processed Image (numpy float32 [0,1])
        """
        try:
            # 1. Load
            img = self.load_image(image_path)
            
            # 2. Resize
            img = self.resize_normalization(img)
            
            # 3. Detect Modality (Bonus logic)
            is_medical, _ = self.detect_medical_likelihood(img)
            
            # 4. Noise Reduction
            img = self.noise_reduction(img, method='gaussian')
            
            # 5. Contrast Enhancement (CLAHE)
            img = self.contrast_enhancement(img)
            
            # 6. Radiology Specific Enhancement (Bonus)
            if enhance_radiology and is_medical:
                img = self.enhance_radiology_contrast(img)
                logger.info("Radiology enhancement applied.")
            
            # 7. Normalize
            processed_img = self.intensity_normalization(img)
            
            logger.info(f"Preprocessing complete for {image_path}. Shape: {processed_img.shape}")
            return processed_img
            
        except Exception as e:
            logger.error(f"Preprocessing failed: {str(e)}")
            raise

# --- EXAMPLE USAGE ---
if __name__ == "__main__":
    processor = MedicalImageProcessor()
    
    # Path to sample image (replace with actual file)
    sample_path = "path/to/mri_brain.jpg"
    
    try:
        # Check if file exists before running example
        if os.path.exists(sample_path):
            result = processor.process_pipeline(sample_path)
            print(f"Success! Processed image max value: {np.max(result)}")
        else:
            print("To test, please provide a valid image path in the script.")
            
    except Exception as e:
        print(f"Error during execution: {e}")
