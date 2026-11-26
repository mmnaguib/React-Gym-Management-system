import React from 'react'
export interface IPrpos{
    title: string;
    desc: string
}
const PageTitle = ({title, desc} : IPrpos) => {
  return (
    <div>
      <h2 className='pageTitle'>{title}</h2>
      <p className='pageDesc'>{desc}</p>
    </div>
  )
}

export default PageTitle
