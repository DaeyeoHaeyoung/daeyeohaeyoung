package com.joeun.daeyeohaeyoung.domain.item.repository;

import com.joeun.daeyeohaeyoung.domain.item.entity.Item;

import java.util.List;

public interface CustomItemRepository {
    public List<Item> findItems(Long cursorId, int size);
}
