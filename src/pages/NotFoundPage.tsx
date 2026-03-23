import React from 'react';
import { Link } from 'react-router-dom';
import { PageFrame } from '../components/common/PageFrame';
import { StatusBlock } from '../components/common/StatusBlock';

export const NotFoundPage = () => {
  return (
    <PageFrame compact>
      <StatusBlock
        tone="empty"
        title="Страница не найдена"
        description="Похоже, адрес изменился или страницы с таким маршрутом здесь нет."
        action={
          <Link className="button button--secondary" to="/ads">
            Перейти к объявлениям
          </Link>
        }
      />
    </PageFrame>
  );
};
