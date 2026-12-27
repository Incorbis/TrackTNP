import { apiClient } from "./client";

export const fetchOfferLetters = () =>
  apiClient.get("/offer-letters/").then((res) => res.data.results ?? res.data);

export const createOfferLetter = (formData) =>
  apiClient
    .post("/offer-letters/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    .then((res) => res.data);

export const updateOfferLetter = (id, formData) =>
  apiClient
    .patch(`/offer-letters/${id}/`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    .then((res) => res.data);

export const deleteOfferLetter = (id) =>
  apiClient.delete(`/offer-letters/${id}/`);
