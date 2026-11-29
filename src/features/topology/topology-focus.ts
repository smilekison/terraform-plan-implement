import type {InfrastructureResource} from "@core/domain";

const PRESET_RESOURCE_ID=/^(three-tier|private-network|simple-web|app-data)-(.+)-r\d+$/;

/**
 * On reload, focus the most recently inserted starter-template group rather
 * than zooming every previously appended template into one unreadable view.
 * Hand-authored topologies still fit all resources.
 */
export function getInitialTopologyFocusIds(resources:Pick<InfrastructureResource,"id">[]):string[]{
 if(resources.length===0)return [];
 const lastResource=resources[resources.length-1];
 const match=lastResource.id.match(PRESET_RESOURCE_ID);
 if(!match)return resources.map(resource=>resource.id);
 const groupPrefix=`${match[1]}-${match[2]}-`;
 const focused=resources.filter(resource=>resource.id.startsWith(groupPrefix)).map(resource=>resource.id);
 return focused.length?focused:resources.map(resource=>resource.id);
}
