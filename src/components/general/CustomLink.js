import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useNavigation } from '../../hooks/useNavigation';

const CustomLink = ({ href, children }) => {
  const { handleInternalLinkClick, handleInternalKeyDown } = useNavigation();
  const { pathname } = useRouter();
  const current =
    href === '/'
      ? pathname === '/'
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      prefetch
      aria-current={current ? 'page' : undefined}
      onClick={(e) => handleInternalLinkClick(e, href)}
      onKeyDown={(e) => handleInternalKeyDown(e, href)}
    >
      {children}
    </Link>
  );
};

export default CustomLink;
