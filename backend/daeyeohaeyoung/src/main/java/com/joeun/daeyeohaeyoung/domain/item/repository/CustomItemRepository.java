package com.joeun.daeyeohaeyoung.domain.item.repository;

import com.joeun.daeyeohaeyoung.domain.item.dto.ItemResponseByDistance;
import com.joeun.daeyeohaeyoung.domain.item.entity.Item;

import java.util.List;

public interface CustomItemRepository {
    public List<Item> findItems(Long cursorId, int size);

    public List<ItemResponseByDistance> findNearbyWithDistance(
            double lat, double lng, double radiusMeters, Long cursorId, int size
    );
}
