import request from '@/utils/request'

/** 耗材导入（校验/落库）数据量大时耗时较长，需大于默认 10s 与 devServer proxy 超时 */
const MATERIAL_IMPORT_TIMEOUT_MS = 300000

/** 产品档案批量修改（可能数千条） */
const MATERIAL_BATCH_UPDATE_TIMEOUT_MS = 600000

// 查询耗材产品列表（GET）；大分页单独加长超时，避免默认 10s 误报（不影响其它接口）
export function listMaterial(query) {
  const pageSize = query && query.pageSize != null ? Number(query.pageSize) : 0
  const largePage = pageSize >= 100
  return request({
    url: '/foundation/material/list',
    method: 'get',
    params: query,
    timeout: largePage ? 60000 : undefined,
    timeoutMsg: largePage ? '耗材列表数据量较大，请稍后重试或减小每页条数' : undefined
  })
}

// 查询耗材产品列表（POST，请求体传参，避免 excludeMaterialIds 等过长导致 400/414）
export function listMaterialPost(data) {
  return request({
    url: '/foundation/material/list',
    method: 'post',
    data: data
  })
}

// 查询所有耗材产品列表
export function listMaterialAll(query) {
  return request({
    url: '/foundation/material/listAll',
    method: 'get',
    params: query
  })
}

/** 预览下一条可落库产品编码（衡水三院按库房分类 GZ/DZ/SJ+5 位） */
export function nextMaterialCode(storeroomId) {
  return request({
    url: '/foundation/material/nextCode',
    method: 'get',
    params: storeroomId != null && storeroomId !== '' ? { storeroomId } : {}
  })
}

/** 采购计划添加明细：产品档案低敏分页（过滤条件在 query 中，含 pageNum/pageSize） */
export function listMaterialPurchasePlanPickPost(data) {
  return request({
    url: '/foundation/material/listPurchasePlanPick',
    method: 'post',
    data
  })
}

// 科室/临床模块专用：产品档案低敏列表（仅必要字段）
export function listMaterialDeptSafe(query) {
  return request({
    url: '/foundation/material/listDeptSafe',
    method: 'get',
    params: query
  })
}

// HIS 收费项目视图列表（v_charge_item）
export function listHisChargeItem(query) {
  return request({
    url: '/foundation/material/hisChargeItem/list',
    method: 'get',
    params: query
  })
}

// 抓取 HIS 收费项目到本地镜像
export function fetchHisChargeItemMirror() {
  return request({
    url: '/foundation/material/hisChargeItem/fetch',
    method: 'post'
  })
}

// 导出 HIS 收费项目维护数据
export function exportHisChargeItem(query) {
  return request({
    url: '/foundation/material/hisChargeItem/export',
    method: 'post',
    params: query,
    responseType: 'blob'
  })
}

// 维护 HIS 收费项目高低值属性（1高值 2低值）
export function updateHisChargeItemValueLevel(data) {
  return request({
    url: '/foundation/material/hisChargeItem/valueLevel',
    method: 'put',
    data
  })
}

// 批量维护 HIS 收费项目高低值属性
export function batchUpdateHisChargeItemValueLevel(data) {
  return request({
    url: '/foundation/material/hisChargeItem/valueLevel/batch',
    method: 'put',
    // 大批量跨页勾选时，给后端分批更新留足时间
    timeout: 120000,
    data
  })
}

// 将产品档案 is_gz 同步到已对照 HIS 收费项目的 value_level
export function syncMaterialValueLevelToHisChargeItem(data) {
  return request({
    url: '/foundation/material/syncHisChargeItemValueLevel',
    method: 'put',
    timeout: 120000,
    data
  })
}

// 绑定耗材与 HIS 收费项目（his_id = charge_item_id）
export function bindMaterialHisChargeItem(data) {
  return request({
    url: '/foundation/material/bindHisChargeItem',
    method: 'post',
    data: data
  })
}

// 解绑耗材与 HIS 收费项目
export function unbindMaterialHisChargeItem(data) {
  return request({
    url: '/foundation/material/unbindHisChargeItem',
    method: 'post',
    data: data
  })
}

// 查询耗材产品详细
export function getMaterial(id) {
  return request({
    url: '/foundation/material/' + id,
    method: 'get'
  })
}

// 根据主条码(udi_no)或产品编码查询产品档案（用于入库扫码带出产品）
export function getMaterialByMainBarcode(mainBarcode) {
  return request({
    url: '/foundation/material/getByMainBarcode',
    method: 'get',
    params: { mainBarcode }
  })
}

// 新增耗材产品
export function addMaterial(data) {
  return request({
    url: '/foundation/material',
    method: 'post',
    data: data
  })
}

// 修改耗材产品
export function updateMaterial(data) {
  return request({
    url: '/foundation/material',
    method: 'put',
    data: data
  })
}

// 删除耗材产品
export function delMaterial(id) {
  return request({
    url: '/foundation/material/' + id,
    method: 'delete'
  })
}

// 推送档案
export function pushMaterialArchive(supplierId) {
  return request({
    url: '/foundation/material/pushArchive',
    method: 'post',
    data: {
      supplierId: supplierId
    }
  })
}

// 批量更新耗材产品名称简码
/** 批量修改产品档案（仅提交需修改的字段） */
export function batchUpdateMaterial(data) {
  return request({
    url: '/foundation/material/batchUpdate',
    method: 'post',
    data,
    timeout: MATERIAL_BATCH_UPDATE_TIMEOUT_MS
  })
}

export function updateMaterialReferred(ids) {
  return request({
    url: '/foundation/material/updateReferred',
    method: 'post',
    data: { ids }
  })
}

/** 耗材档案新增导入：校验 */
export function validateMaterialImportAdd(file) {
  const formData = new FormData()
  formData.append('file', file)
  return request({
    url: '/foundation/material/importAddValidate',
    method: 'post',
    data: formData,
    timeout: MATERIAL_IMPORT_TIMEOUT_MS,
    headers: { 'Content-Type': 'multipart/form-data', repeatSubmit: false }
  })
}

/** 耗材档案新增导入：落库 */
export function importMaterialAddData(file, confirm) {
  const formData = new FormData()
  formData.append('file', file)
  return request({
    url: '/foundation/material/importAddData?confirm=' + !!confirm,
    method: 'post',
    data: formData,
    timeout: MATERIAL_IMPORT_TIMEOUT_MS,
    headers: { 'Content-Type': 'multipart/form-data', repeatSubmit: false }
  })
}

/** 新增导入：准备分块任务 */
export function importMaterialAddPrepare(file) {
  const formData = new FormData()
  formData.append('file', file)
  return request({
    url: '/foundation/material/importAddPrepare',
    method: 'post',
    data: formData,
    timeout: MATERIAL_IMPORT_TIMEOUT_MS,
    headers: { 'Content-Type': 'multipart/form-data', repeatSubmit: false }
  })
}

/** 新增导入：按块落库（回报真实进度） */
export function importMaterialAddChunk(taskId, limit = 1000) {
  return request({
    url: '/foundation/material/importAddChunk',
    method: 'post',
    params: { taskId, limit },
    timeout: MATERIAL_IMPORT_TIMEOUT_MS,
    headers: { repeatSubmit: false }
  })
}

/** 耗材档案更新导入：校验 */
export function validateMaterialImportUpdate(file) {
  const formData = new FormData()
  formData.append('file', file)
  return request({
    url: '/foundation/material/importUpdateValidate',
    method: 'post',
    data: formData,
    timeout: MATERIAL_IMPORT_TIMEOUT_MS,
    headers: { 'Content-Type': 'multipart/form-data', repeatSubmit: false }
  })
}

/** 耗材档案更新导入：落库 */
export function importMaterialUpdateData(file, confirm) {
  const formData = new FormData()
  formData.append('file', file)
  return request({
    url: '/foundation/material/importUpdateData?confirm=' + !!confirm,
    method: 'post',
    data: formData,
    timeout: MATERIAL_IMPORT_TIMEOUT_MS,
    headers: { 'Content-Type': 'multipart/form-data', repeatSubmit: false }
  })
}

/** 更新导入：准备分块任务 */
export function importMaterialUpdatePrepare(file) {
  const formData = new FormData()
  formData.append('file', file)
  return request({
    url: '/foundation/material/importUpdatePrepare',
    method: 'post',
    data: formData,
    timeout: MATERIAL_IMPORT_TIMEOUT_MS,
    headers: { 'Content-Type': 'multipart/form-data', repeatSubmit: false }
  })
}

/** 更新导入：按块落库 */
export function importMaterialUpdateChunk(taskId, limit = 500) {
  return request({
    url: '/foundation/material/importUpdateChunk',
    method: 'post',
    params: { taskId, limit },
    timeout: MATERIAL_IMPORT_TIMEOUT_MS,
    headers: { repeatSubmit: false }
  })
}

/** 更新导入：勾选创建系统中不存在的生产厂家 */
export function createFactoriesForMaterialImport(names) {
  return request({
    url: '/foundation/material/importUpdateCreateFactories',
    method: 'post',
    data: { names },
    timeout: MATERIAL_IMPORT_TIMEOUT_MS
  })
}

// 产品档案停用（记录停用原因）
export function disableMaterial(id, reason) {
  return request({
    url: '/foundation/material/disable',
    method: 'put',
    data: { id, reason }
  })
}

// 产品档案启用（记录启用原因）
export function enableMaterial(id, reason) {
  return request({
    url: '/foundation/material/enable',
    method: 'put',
    data: { id, reason }
  })
}

// 查询产品档案启用停用记录
export function getMaterialStatusLog(id) {
  return request({
    url: '/foundation/material/' + id + '/statusLog',
    method: 'get'
  })
}

// 查询产品档案变更记录
export function getMaterialChangeLog(id) {
  return request({
    url: '/foundation/material/' + id + '/changeLog',
    method: 'get'
  })
}

// 查询产品档案时间轴（合并启用停用与变更记录）
export function getMaterialTimeline(id) {
  return request({
    url: '/foundation/material/' + id + '/timeline',
    method: 'get'
  })
}

// 查询产品档案入库记录-供应商树
export function getMaterialInboundSuppliers(id) {
  return request({
    url: '/foundation/material/' + id + '/inboundSuppliers',
    method: 'get'
  })
}

// 查询产品档案入库记录
export function getMaterialInboundRecords(id, query) {
  return request({
    url: '/foundation/material/' + id + '/inboundRecords',
    method: 'get',
    params: query
  })
}

export function sleft(str,x){
		if(str){
			return str.slice(0,x);
		}else
			return '';
	}
export function sright(str,x){
		if(str) {
			return str.slice(-x);
		}else
			return '';
	}

//解析辅条码
export function jxFtm(as_tmh){
  			var _ftm={};
  			if(as_tmh.length<8){
  				_ftm.ph=as_tmh;
  				_ftm.yxq="";
  				_ftm.ftm=as_tmh;
  				return _ftm;
  			}
  		  	var ls_return_ftm,ls_return_ph = "",ls_yxq,Is_ph,Is_flag,ls_temp_tmh;
  			var Idt_return_yxq = "2030-01-01";
  			as_tmh=as_tmh.replace(/[(|)|（|）/]/g, "");
  			ls_return_ftm=as_tmh.trim();

  			if ("11"==sleft(ls_return_ftm,2) || "13"==sleft(ls_return_ftm,2)){

  					_ftm.scrq="20"+sleft(sright(sleft(ls_return_ftm,8),6),2)+"-"+(sright(sleft(ls_return_ftm,8),6).substring(2,4)+"-"+sright(sright(sleft(ls_return_ftm,8),6),2));
  					ls_return_ftm=sright(ls_return_ftm,ls_return_ftm.length -8)
  			}else {
  				//_ftm.scrq = new Date();
  				_ftm.scrq="";//new Date()
  			}
  			var li_len=ls_return_ftm.length;
  			if (sleft(ls_return_ftm,2)=='17' || sleft(ls_return_ftm,2)=='15' ){//|| sleft(ls_return_ftm,2)==("21")
  				ls_yxq=sleft(ls_return_ftm,8); //根据辅条码解析有效期
  				if (sright(ls_yxq,2)==("00")){
  					Idt_return_yxq = "20"+sleft(sright(ls_yxq,6),2)+"-"+(sright(ls_yxq,6).substring(2,4))+"-28";
  				}
  				else{
  					Idt_return_yxq="20"+sleft(sright(ls_yxq,6),2)+"-"+(sright(ls_yxq,6).substring(2,4))+"-"+sright(sright(ls_yxq,6),2);
  				}
  				if(sright(sleft(as_tmh,10),2)=='11'){
  					_ftm.scrq="20"+sleft(sright(sleft(ls_return_ftm,16),6),2)+"-"+(sright(sleft(ls_return_ftm,16),6).substring(2,4)+"-"+sright(sright(sleft(ls_return_ftm,16),6),2));
  					ls_return_ftm=sright(ls_return_ftm,ls_return_ftm.length -8)
  				}
  				//根据辅条码解析批号
  				if(!compareDate(Idt_return_yxq,'1900-01-01')){
  					ls_yxq=sleft(ls_return_ftm,10)
  					Idt_return_yxq="20"+sleft(sright(ls_yxq,6),2)+"-"+(sright(ls_yxq,6).substring(2,4))+"-"+sright(sright(ls_yxq,6),2);
  					Is_ph=sright(ls_return_ftm,li_len - 10)
  				}else{
  				    Is_ph=sright(ls_return_ftm,li_len -8)
  			    }
  				Is_flag=sleft(Is_ph,2);

  				if(Is_flag == '11'){
  					if(Is_ph.length <= 10){
  						Is_ph = sright(Is_ph,Is_ph.length-1)
  					}else{
  						Is_ph = sright(Is_ph,Is_ph.length-8)
  					}
  					Is_flag = sleft(Is_ph,2)
  				}


  				if ("10"==(Is_flag )){
  						if(Is_ph.length>12){
  								if( sright(sleft(Is_ph,Is_ph.length-3),2)==("91")||sright(sleft(Is_ph,Is_ph.length-3),2)==("21")){
  									ls_return_ph=sright(sleft(Is_ph,Is_ph.length-5),(sleft(Is_ph,Is_ph.length-5)).length-2);
  								}else if(sright(sleft(Is_ph,Is_ph.length-4),2)==("91")||sright(sleft(Is_ph,Is_ph.length-4),2)==("21")){
  									ls_return_ph=sright(sleft(Is_ph,Is_ph.length-6),(sleft(Is_ph,Is_ph.length-6)).length-2);
  									if(sleft(sright(Is_ph,6),2)=='21'){
  										ls_return_ph=sright(sleft(Is_ph,Is_ph.length-6),(sleft(Is_ph,Is_ph.length-6)).length-2)+'-'+sright(Is_ph,6).substring(2);
  									}else{
  										ls_return_ph=sright(sleft(Is_ph,Is_ph.length-6),(sleft(Is_ph,Is_ph.length-6)).length-2);
  									}

  								}else if(sright(sleft(Is_ph,13),2) == '21'){
  									//ls_return_ph = sright(sleft(Is_ph,11),9);
  									ls_return_ph = sright(sleft(Is_ph,11),9)+"-"+Is_ph.substring(13);
  								}else if(sright(sleft(Is_ph,12),2) == '21'){
  									//ls_return_ph = sright(sleft(Is_ph,10),8);
  									ls_return_ph = sright(sleft(Is_ph,10),8)+"-"+Is_ph.substring(12);
  								}else{
  									ls_return_ph=sright(Is_ph,Is_ph.length-2);

  								}
  						}else{
  							ls_return_ph=sright(Is_ph,Is_ph.length-2);
  						}
  				}else if("21"==(Is_flag )){
  					if(Is_ph.length >= 30){
  						ls_return_ph = sright(Is_ph,10)
  					}else{
  						ls_return_ph = sright(Is_ph,Is_ph.length-2)
  					}
  				}else if("13"==(Is_flag )){
  					_ftm.scrq = '20'+sleft(sright(sleft(Is_ph,8),6),2)+'-'+sright(sleft(Is_ph,8),6).substring(2,4)+'-'+sright(sright(sleft(Is_ph,8),6),2);
  					ls_return_ftm = sright(Is_ph,Is_ph.length -8);
  					ls_return_ph = sright(ls_return_ftm,li_len-2);
  				}
  				else if("30"==(Is_flag )){
  					if(sright(sleft(Is_ph,5),2)==("10") && (sleft(Is_ph,5).substring(2,3)).isNumeric()){
  						ls_return_ph=sright(Is_ph,Is_ph.length-5);
  					}else if(sright(sleft(Is_ph,6),2)==("10") && (sleft(Is_ph,6).substring(2,4)).isNumeric()){
  						ls_return_ph=sright(Is_ph,Is_ph.length-6);
  					}else if(sright(sleft(Is_ph,7),2)==("10") && (sleft(Is_ph,7).substring(2,5)).isNumeric()){
  						ls_return_ph=sright(Is_ph,Is_ph.length-7);
  					}else{
  						ls_return_ph="";
  					}
  				}else{
  					if(sleft(Is_flag,1)==''){
  						ls_return_ph = sright(Is_ph,Is_ph.length-1)
  					}else{
  						ls_return_ph = ''
  					}
  				}
  			}else if(sleft(ls_return_ftm,4) == '*+$$'){
  				Idt_return_yxq = '20'+ls_return_ftm.substring(9,11)+'-'+ls_return_ftm.substring(7,9)+'-28'
  				ls_return_ph = ls_return_ftm.substring(11,24)
  			}else if(sleft(ls_return_ftm,1)=='+'){
  				if(sleft(ls_return_ftm,3)=='+$$'){
  					if(sleft(ls_return_ftm,4)!='+$$0'&&sleft(ls_return_ftm,4)!='+$$1'&&sleft(ls_return_ftm,4)!='+$$2'){
  						if(sleft(ls_return_ftm,7)=='+$$9000'){
  							if(ls_return_ftm.substring(9,10)!='0'&&ls_return_ftm.substring(9,10)!='1'){
  								Idt_return_yxq=getDateByDay(parseInt(ls_return_ftm.substring(12,15))-1,"20"+ls_return_ftm.substring(10,12)+"-01-01");
  								ls_return_ph = sleft(sright(ls_return_ftm,li_len-15),(sright(ls_return_ftm,li_len-15)).length-2);
  							}else{
  								if(ls_return_ftm.substring(7,9)!='00'){
  									Idt_return_yxq = '20'+ls_return_ftm.substring(11,13)+'-'+ls_return_ftm.substring(9,11)+'-'+ls_return_ftm.substring(8,2);
  								}else{
  									Idt_return_yxq = '20'+ls_return_ftm.substring(11,13)+'-'+ls_return_ftm.substring(9,11)+'-'+'28';
  								}
  								ls_return_ph = sleft(sright(ls_return_ftm,li_len-13),sleft(sright(ls_return_ftm,li_len-13))-2);
  							}
  						}else if(sleft(ls_return_ftm,5) == '+$$80' && li_len == 20){
  							Idt_return_yxq = '20'+ls_return_ftm.substring(7,9)+'-'+ls_return_ftm.substring(9,11)+'-'+ls_return_ftm.substring(11,13);
  							ls_return_ph = sleft(sright(ls_return_ftm,li_len-13),(sright(ls_return_ftm,li_len-13)).length-2);
  						}else{
  							if(ls_return_ftm.substring(4,6)!='00'){
  								Idt_return_yxq = '20'+ls_return_ftm.substring(8,10)+'-'+ls_return_ftm.substring(6,8)+'-'+ls_return_ftm.substring(4,6);
  							}else{
  								Idt_return_yxq = '20'+ls_return_ftm.substring(8,10)+'-'+ls_return_ftm.substring(6,8)+'-'+'28';
  							}
  							ls_return_ph = sleft(sright(ls_return_ftm,li_len-10),(sright(ls_return_ftm,li_len-10)).length-2);
  						}
  					}else{
  						if(sleft(ls_return_ftm,4) != '+$$2' ){
  							if(ls_return_ftm.substring(3,5)!='02'){
  								Idt_return_yxq = '20'+ls_return_ftm.substring(5,7)+'-'+ls_return_ftm.substring(3,5)+'-'+'30';
  							}else{
  								Idt_return_yxq = '20'+ls_return_ftm.substring(5,7)+'-'+ls_return_ftm.substring(3,5)+'-'+'28';
  							}
  							ls_return_ph = sleft(sright(ls_return_ftm,li_len-7),(sright(ls_return_ftm,li_len-7)).length-2);
  						}else{
  							if(ls_return_ftm.substring(5,7)!='02'){
  								Idt_return_yxq = '20'+ls_return_ftm.substring(3,5)+'-'+ls_return_ftm.substring(5,7)+'-'+'30';
  							}else{
  								Idt_return_yxq = '20'+ls_return_ftm.substring(3,5)+'-'+ls_return_ftm.substring(5,7)+'-'+'28';
  							}
  							if(sleft(ls_return_ftm,4)=='+$$2'){
  								ls_return_ph = sleft(sright(ls_return_ftm,li_len-7),(sright(ls_return_ftm,li_len-7)).length); //开平解析	+$$2106U270763127682E
  							}else{
  								ls_return_ph = sleft(sright(ls_return_ftm,li_len-7),(sright(ls_return_ftm,li_len-7)).length-2);
  							}
  						}
  					}
  				}else{
  					Idt_return_yxq = getDateByDay(parseInt(ls_return_ftm.substring(3,6))-1,'20'+ls_return_ftm.substring(1,3)+'-'+'01-01');
  					ls_return_ph = sleft(sright(ls_return_ftm,li_len-6),(sright(ls_return_ftm,li_len-6)).length-2);
  				}
  			}





  			else if( sleft(ls_return_ftm,2) =='10'){
  				Is_ph = ls_return_ftm;
  				if( Is_ph.length > 12 && Is_ph.length<=18){
  					if(sright(sleft(Is_ph,Is_ph.length-3),2) == '91' || sright(sleft(Is_ph,Is_ph.length-3),2) == '21'){
  						ls_return_ph = sright(sleft(Is_ph,Is_ph.length-5),sleft(Is_ph,Is_ph.length-5).length-2)+'-'+Is_ph.substring(sleft(Is_ph,Is_ph.length-3).length);
  						Idt_return_yxq = '2030-01-01';
  					}else if(sright(sleft(Is_ph,Is_ph.length-4),2) == '91' || sright(sleft(Is_ph,Is_ph.length-4),2) == '21'){
  							ls_return_ph = sright(sleft(Is_ph,Is_ph.length-6),sleft(Is_ph,Is_ph.length-6).length-2)+'-'+Is_ph.substring(sleft(Is_ph,Is_ph.length-4).length);
  							Idt_return_yxq = '2030-01-01';
  					}
  					else if(Is_ph.length == 27){
  						Idt_return_yxq = '20'+ls_return_ftm.substring(10,12)+'-'+ls_return_ftm.substring(12,14)+'-'+ls_return_ftm.substring(14,16);
  						ls_return_ph = Is_ph.substring(3,6);
  					}else if(Is_ph.length == 28){
  						Idt_return_yxq = '20'+ls_return_ftm.substring(12,14)+'-'+ls_return_ftm.substring(14,16)+'-'+ls_return_ftm.substring(16,18);
  						ls_return_ph = Is_ph.substring(3,8);
  					}
  					else if(Is_ph.length == 32){
  						Idt_return_yxq = '20'+(sleft(sright(ls_return_ftm,20),6).substring(0,2)+'-'+(sleft(sright(ls_return_ftm,20),6).substring(2,4)+'-'+sright(sleft(sright(ls_return_ftm,20),6),2)));
  						ls_return_ph = sright(sleft(Is_ph,10),8);
  					}
  					else if(sleft(sright(ls_return_ftm,8),2) == '17'){
  						ls_return_ph = sleft(ls_return_ftm,li_len -8).substring(2,li_len -8);
  						if( sright(ls_return_ftm,2) != '00'){
  							Idt_return_yxq = '20'+sright(ls_return_ftm,6).substring(0,2)+'-'+sright(ls_return_ftm,6).substring(2,4)+'-'+sright(ls_return_ftm,6).substring(4,6);
  						}else{
  							if( sright(ls_return_ftm,6).substring(2,4) == '02'){
  								Idt_return_yxq = '20'+sright(ls_return_ftm,6).substring(0,2)+'-'+sright(ls_return_ftm,6).substring(2,4)+'-28';
  							}else{
  								Idt_return_yxq = '20'+sright(ls_return_ftm,6).substring(0,2)+'-'+sright(ls_return_ftm,6).substring(2,4)+'-30';
  							}
  						}
  					}else{
  						ls_return_ph = sright(Is_ph,(Is_ph).length-2);
  						Idt_return_yxq = '2030-01-01';
  					}
  				}else if(Is_ph.length > 18&&Is_ph.length<=25){//(10)32300102(17)251207(21)00984 21后面为SN序列号
  						//去除序列号位数
  						if(sleft(sright(ls_return_ftm,7),2)=='21'){
  							ls_return_ftm=ls_return_ftm.substring(0,li_len-7);
  							ls_return_ph = ls_return_ftm.substring(2,ls_return_ftm.length -8);
  						}else if(sleft(sright(ls_return_ftm,6),2)=='21'){
  							ls_return_ftm=ls_return_ftm.substring(0,li_len-6);
  							ls_return_ph = ls_return_ftm.substring(2,ls_return_ftm.length -8);
  						}else if(sleft(sright(ls_return_ftm,13),2)=='21'){
  							ls_return_ftm=ls_return_ftm.substring(0,li_len-13);
  							ls_return_ph = ls_return_ftm.substring(2);
  						}

  						if(sleft(sright(ls_return_ftm,8),2)=='17'){
  							Idt_return_yxq = '20'+sright(ls_return_ftm,6).substring(0,2)+'-'+sright(ls_return_ftm,6).substring(2,4)+'-'+sright(ls_return_ftm,6).substring(4,6);
  						}
  				}else if(Is_ph.length > 25){//(10)230318(11)230318(17)250317(21)0618第一种
  						//去除序列号位数
  						if(sleft(sright(ls_return_ftm,7),2)=='21'){
  							ls_return_ftm=ls_return_ftm.substring(0,li_len-7);
  						}else if(sleft(sright(ls_return_ftm,6),2)=='21'){
  							ls_return_ftm=ls_return_ftm.substring(0,li_len-6);
  						}else if(sleft(sright(ls_return_ftm,12),2)=='21'){
  							//(10)212240521(17)260307(21)5025120424第二种
  							ls_return_ftm=ls_return_ftm.substring(0,li_len-12);
  						}
  						if(ls_return_ftm.length<24){//第二种(10)212240521(17)260307
  							if(sleft(sright(Is_ph,12),2)=='21'){
  								ls_return_ph = ls_return_ftm.substring(2,ls_return_ftm.length -8)+'-'+sright(Is_ph,12).substring(2);
  							}else{
  								ls_return_ph = ls_return_ftm.substring(2,ls_return_ftm.length -8);
  							}
  							ls_return_ftm=sright(ls_return_ftm,8);//(17)260307第二种
  							if(sleft(sright(ls_return_ftm,8),2)=='17'){
  								Idt_return_yxq = '20'+sright(ls_return_ftm,6).substring(0,2)+'-'+sright(ls_return_ftm,6).substring(2,4)+'-'+sright(ls_return_ftm,6).substring(4,6);
  							}
  						}else{//(10)230318(11)230318(17)250317=24位第一种
  							ls_return_ph = ls_return_ftm.substring(2,ls_return_ftm.length -16);
  							ls_return_ftm=sright(ls_return_ftm,16);//(11)230318(17)250317第一种
  							if(sleft(sright(ls_return_ftm,8),2)=='17'){
  								Idt_return_yxq = '20'+sright(ls_return_ftm,6).substring(0,2)+'-'+sright(ls_return_ftm,6).substring(2,4)+'-'+sright(ls_return_ftm,6).substring(4,6);
  							}
  							if(sleft(sleft(ls_return_ftm,8),2)=='11'){
  								_ftm.scrq = '20'+sleft(ls_return_ftm,8).substring(2,4)+'-'+sleft(ls_return_ftm,8).substring(4,6)+'-'+sleft(ls_return_ftm,8).substring(6,8);
  							}
  						}
  				}else{
  					ls_return_ph = sright(Is_ph,(Is_ph).length-2);
  					Idt_return_yxq = '2030-01-01';
  				}
  			}else if( sleft(ls_return_ftm,2) == '21'){
  				Idt_return_yxq = '2030-01-01';
  				ls_return_ph = sright(ls_return_ftm,(ls_return_ftm).length-2);
  			}else{
  				ls_return_ph = ''
  				Idt_return_yxq = '2030-01-01';
  			}
  				_ftm.ph=ls_return_ph;
  				_ftm.yxq=Idt_return_yxq;
  				_ftm.ftm=as_tmh;
  				return _ftm;

       }

//解析主条码
export function jxTm(as_tmh){
       			var _ztm={};
       			var _ftm={};
       			var Is_ztm,ls_return_ztm,ls_ftm,ls_return_ftm,Idt_return_yxq,ls_return_ph;
       			as_tmh=as_tmh.replace(/[(|)|（|）/]/g, "");
       			var li_len = as_tmh.length;
       			if(li_len>24 &&("10"===(sleft(as_tmh,2)) ||"00"===(sleft(as_tmh,2)) || "01"===(sleft(as_tmh,2)) || "02"===(sleft(as_tmh,2)))){
       			   if(li_len==40||li_len==41){
       					if("17"===(as_tmh.substring(17,19))){
       						Is_ztm=sleft(as_tmh,17); //得到主条码
       						ls_return_ztm = ''+sleft(Is_ztm,2)+''+sright(Is_ztm,Is_ztm.length-2);
       						ls_ftm=sright(as_tmh,li_len -17); //得到辅条码
       					}else{
       						Is_ztm=sleft(as_tmh,16); //得到主条码
       						ls_return_ztm = ''+sleft(Is_ztm,2)+''+sright(Is_ztm,Is_ztm.length-2);
       						ls_ftm=sright(as_tmh,li_len -16); //得到辅条码
       					}
       			   }else if(li_len==43||li_len==44){
       					Is_ztm=sleft(as_tmh,20); //得到主条码
       					ls_return_ztm = ''+sleft(Is_ztm,2)+''+sright(Is_ztm,Is_ztm.length-2);
       					ls_ftm=sright(as_tmh,li_len -20); //得到辅条码
       					if(sleft(as_tmh,2) == '00'){
       						Is_ztm = sleft(as_tmh,20); //得到主条码
       						ls_return_ztm = ''+sleft(Is_ztm,2)+''+sright(Is_ztm,Is_ztm.length-2);
       						ls_ftm = sright(as_tmh,li_len - 20); //得到辅条码
       					}else if(sleft(as_tmh,2) == '01'){
       						Is_ztm = sleft(as_tmh,16); //得到主条码
       						ls_return_ztm = ''+sleft(Is_ztm,2)+''+sright(Is_ztm,Is_ztm.length-2);
       						ls_ftm = sright(as_tmh,li_len -16); //得到辅条码
       					}

       				}else if(li_len==47){
       				   if(sright(sleft(as_tmh,18),2)=='11'){
       						Is_ztm = sleft(as_tmh,16); //得到主条码
       						ls_return_ztm = ''+sleft(Is_ztm,2)+''+sright(Is_ztm,Is_ztm.length-2);
       						ls_ftm = sright(as_tmh,li_len -16) //得到辅条码
       					}else{
       						Is_ztm = sleft(as_tmh,15) //得到主条码
       						ls_return_ztm = ''+sleft(Is_ztm,2)+''+sright(Is_ztm,Is_ztm.length-2);
       						ls_ftm = sright(as_tmh,li_len -15)
       				    }
       				}else if(li_len == 37){
       					//第17和18是17则前16位是主条码
       					if(sright(sleft(as_tmh,18),2)=='17'){
       						Is_ztm = sleft(as_tmh,16); //得到主条码
       						ls_return_ztm = ''+sleft(Is_ztm,2)+''+sright(Is_ztm,Is_ztm.length-2);
       						ls_ftm = sright(as_tmh,li_len -16) //得到辅条码
       					}else{
       						Is_ztm = sleft(as_tmh,15); //得到主条码
       						ls_return_ztm = ''+sleft(Is_ztm,2)+''+sright(Is_ztm,Is_ztm.length-2);
       						ls_ftm = sright(as_tmh,li_len -15) //得到辅条码
       					}
       				}else if(li_len == 46 || li_len == 45 || li_len == 48){
       					if(sright(sleft(as_tmh,18),2)=='17'){
       						Is_ztm = sleft(as_tmh,16); //得到主条码
       						ls_return_ztm = ''+sleft(Is_ztm,2)+''+sright(Is_ztm,Is_ztm.length-2);
       						ls_ftm = sright(as_tmh,li_len -16) //得到辅条码
       					}else if(sright(sleft(as_tmh,18),2)=='11'){
       						Is_ztm = sleft(as_tmh,16); //得到主条码
       						ls_return_ztm = ''+sleft(Is_ztm,2)+''+sright(Is_ztm,Is_ztm.length-2);
       						ls_ftm = sright(as_tmh,li_len -16) //得到辅条码
       					}else if(sright(sleft(as_tmh,18),2)=='10'){
       						Is_ztm = sleft(as_tmh,16); //得到主条码
       						ls_return_ztm = ''+sleft(Is_ztm,2)+''+sright(Is_ztm,Is_ztm.length-2);
       						ls_ftm = sright(as_tmh,li_len -16) //得到辅条码
       					}else{
       						Is_ztm = sleft(as_tmh,15); //得到主条码
       						ls_return_ztm = ''+sleft(Is_ztm,2)+''+sright(Is_ztm,Is_ztm.length-2);
       						ls_ftm = sright(as_tmh,li_len -15) //得到辅条码
       				      }
       				}else if(li_len==32){
       					Is_ztm = sleft(as_tmh,16);//得到主条码
       					ls_return_ztm = ''+sleft(Is_ztm,2)+''+sright(Is_ztm,Is_ztm.length-2);
       					ls_ftm = sright(as_tmh,li_len -16); //得到辅条码
       				}else if(li_len==25&&as_tmh.indexOf('-')>-1){
       					Is_ztm = as_tmh;
       					ls_return_ztm = ''+sleft(as_tmh,2)+''+sright(as_tmh,as_tmh.length-2);
       				}else if(li_len==28){
       					Is_ztm = as_tmh;
       					ls_return_ztm = ''+sleft(as_tmh,2)+''+sright(as_tmh,as_tmh.length-2);
       				}
       				else{
       					Is_ztm=sleft(as_tmh,16); //得到主条码
       					ls_return_ztm = ''+sleft(Is_ztm,2)+''+sright(Is_ztm,Is_ztm.length-2);
       					ls_ftm=sright(as_tmh,li_len -16); //得到辅条码
       				}

       				ls_return_ftm=ls_ftm;

       				_ftm=jxFtm(ls_return_ftm);

       				_ztm.ztm=ls_return_ztm;
       				_ztm.ftm=_ftm.ftm;
       				_ztm.yxq=_ftm.yxq;
       				_ztm.ph=_ftm.ph;
       				_ztm.scrq=_ftm.scrq;
       			}else if(li_len>24 && "+"===(sleft(as_tmh,1))){

       				ls_return_ztm=sleft(as_tmh,as_tmh.indexOf('/')-1);
       				ls_return_ftm=sright(as_tmh,as_tmh.length-as_tmh.indexOf('/'));

       				var day=Integer.valueOf(ls_return_ftm.substring(2,5))-1;
       				Idt_return_yxq = getDateByDay(day,"20"+sleft(ls_return_ftm,2)+"-01-01");
       				ls_return_ph=sleft(sright(ls_return_ftm,li_len-5),(sright(ls_return_ftm,li_len-5)).length-4);

       				_ztm.ztm=ls_return_ztm;
       				_ztm.ftm=ls_return_ftm;
       				_ztm.yxq=Idt_return_yxq;
       				_ztm.ph=ls_return_ph;

       				_ztm.scrq=getDateByDay(-180);
       			}
       			else{
       				Is_ztm=as_tmh;
       				ls_return_ztm = ''+sleft(as_tmh,2)+''+sright(as_tmh,as_tmh.length-2);
       				_ztm.ztm=ls_return_ztm;
       			}
       			return _ztm;
       	}

