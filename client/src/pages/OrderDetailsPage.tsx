import type { FC } from 'react';
import { useParams } from 'react-router';

export const OrderDetailsPage: FC = () => {
  const { id } = useParams<{ id: string }>();

  return <h1 className="text-2xl font-semibold">Order {id}</h1>;
};
