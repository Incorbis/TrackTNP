import { apiClient } from "./client";

export const fetchEvents = () =>
  apiClient.get("/events/").then((res) => res.data.results ?? res.data);

export const createEvent = (data) =>
  apiClient.post("/events/", data).then((res) => res.data);

export const updateEvent = (id, data) =>
  apiClient.patch(`/events/${id}/`, data).then((res) => res.data);

export const deleteEvent = (id) => apiClient.delete(`/events/${id}/`);
