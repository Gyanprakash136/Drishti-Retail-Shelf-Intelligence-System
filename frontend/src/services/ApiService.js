import axios from 'axios';

const API_URL = 'http://localhost:5000/detect';

export const detectProducts = async (imageFile) => {
  const formData = new FormData();
  formData.append('image', imageFile);

  try {
    const response = await axios.post(API_URL, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 15000, // 15s timeout
    });

    if (response.data.status !== "success" || !response.data) {
       throw new Error("Invalid response from server.");
    }
    
    return response.data;
  } catch (error) {
    if (error.code === 'ECONNABORTED') {
      throw new Error("Request timed out. Please try again.");
    }
    // Forward standard Axios response message or generic handler
    throw new Error(error.response?.data?.message || "AI pipeline failed. Please try again.");
  }
};
