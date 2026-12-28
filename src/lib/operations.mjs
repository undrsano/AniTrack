// Server and static builds share this fixed set of read-only operations.
const card = `
  id idMal title { romaji english native } coverImage { large medium extraLarge color }
  bannerImage description(asHtml:false) genres averageScore episodes duration status format
  season seasonYear nextAiringEpisode { episode airingAt }
`
export const operations = {
  list: `query($page:Int,$perPage:Int,$search:String,$genres:[String],$year:Int,$season:MediaSeason,$format:MediaFormat,$status:MediaStatus,$sort:[MediaSort],$mal:[Int],$ids:[Int],$exclude:[Int]) {
    Page(page:$page,perPage:$perPage) {
      pageInfo { total currentPage lastPage hasNextPage perPage }
      media(type:ANIME,isAdult:false,search:$search,idMal_in:$mal,id_in:$ids,id_not_in:$exclude,genre_in:$genres,seasonYear:$year,season:$season,format:$format,status:$status,sort:$sort) { ${card} }
    }
  }`,
  detail: `query($id:Int!) {
    Media(id:$id,type:ANIME,isAdult:false) {
      ${card}
      popularity favourites tags { id name category rank } source countryOfOrigin trailer { id site }
      studios { nodes { id name isAnimationStudio } }
      characters(sort:ROLE,perPage:12) { edges { role node { id name { full native } image { large medium } } } }
      staff(perPage:8) { edges { role node { id name { full } image { large } } } }
      relations { edges { relationType node {
        id idMal type isAdult title { romaji english native } coverImage { large medium extraLarge color } format status
      } } }
    }
  }`,
  russian: `query($ids:String!){animes(ids:$ids,limit:50){id russian description}}`,
  searchRu: `query($search:String!){animes(search:$search,limit:50){id russian}}`,
}
export function endpoint(key) {
  return key === 'russian' || key === 'searchRu'
    ? 'https://shikimori.io/api/graphql'
    : 'https://graphql.anilist.co'
}
