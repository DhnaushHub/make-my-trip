package com.makemytrip.makemytrip.controllers.dto;

import java.util.List;

public record PaginatedResponse<T>(
    List<T> items,
    int currentPage,
    int pageSize,
    long totalRecords,
    int totalPages
) {
    public static <T> PaginatedResponse<T> of(List<T> items, int currentPage, int pageSize, long totalRecords) {
        int totalPages = (int) Math.ceil((double) totalRecords / pageSize);
        return new PaginatedResponse<>(items, currentPage, pageSize, totalRecords, totalPages);
    }
}
