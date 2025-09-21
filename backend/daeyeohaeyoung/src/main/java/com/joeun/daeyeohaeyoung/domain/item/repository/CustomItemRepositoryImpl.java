package com.joeun.daeyeohaeyoung.domain.item.repository;

import com.joeun.daeyeohaeyoung.domain.item.dto.ItemResponse;
import com.joeun.daeyeohaeyoung.domain.item.entity.Item;
import com.querydsl.jpa.impl.JPAQueryFactory;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;

import static com.joeun.daeyeohaeyoung.domain.item.entity.QItem.item;

@Repository
@RequiredArgsConstructor
public class CustomItemRepositoryImpl implements CustomItemRepository {

    private final JPAQueryFactory queryFactory;

    public List<Item> findItems(Long cursorId, int size) {
        return queryFactory.selectFrom(item)
                .where(cursorId != null ? item.id.lt(cursorId) : null)
                .orderBy(item.id.desc())
                .limit(size)
                .fetch();
    }
}
