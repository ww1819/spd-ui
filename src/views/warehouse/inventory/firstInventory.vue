<template>
  <div class="app-container list-page first-inventory-page inv-detail-query">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <div class="ctk-query-top-fields">
          <div class="more-search-dynamic-field more-search-field--text">
            <el-input
              v-model="queryParams.supplierKeyword"
              placeholder="供应商"
              clearable
              class="more-search-input more-search-input--dynamic"
              @keyup.enter.native="handleQuery"
            />
          </div>
          <div
            v-for="t in moreSearchTypes"
            :key="t"
            class="more-search-dynamic-field"
            :class="t === 'warehouse' ? 'more-search-field--select' : 'more-search-field--text'"
          >
            <template v-if="t === 'warehouse'">
              <div class="query-select-wrapper more-search-select-wrap">
                <SelectWarehouse
                  v-model="queryParams.warehouseId"
                  :excludeWarehouseType="['设备', '高值']"
                  placeholder="仓库"
                />
              </div>
            </template>
            <el-input
              v-else
              v-model="moreSearchKeywords[t]"
              :placeholder="moreSearchPlaceholderFor(t)"
              clearable
              class="more-search-input more-search-input--dynamic"
              @keyup.enter.native="handleQuery"
            />
          </div>
        </div>
        <!-- 仅用于读写「更多检索」本地默认，界面不展示 -->
        <more-search-bar
          ref="moreSearchBar"
          class="ctk-more-search-bar--hidden"
          v-model="moreSearchTypes"
          :options="moreSearchOptions"
          :storage-key="moreSearchStorageKey"
          :default-types="builtInMoreSearchDefaults"
          :auto-load="false"
          :show-picker="false"
          :show-save="false"
          :show-search-actions="false"
          @change="onMoreSearchTypesChange"
        />

        <el-row :gutter="16" class="query-row-second">
          <el-col :span="24" class="query-row-second-inner">
            <el-form-item label="日期" class="query-item-inline query-item-date-range">
              <el-date-picker
                v-model="queryParams.beginDate"
                type="date"
                value-format="yyyy-MM-dd"
                placeholder="起始日期"
                clearable
                class="query-date-picker query-date-start"
              />
              <span class="query-date-sep">至</span>
              <el-date-picker
                v-model="queryParams.endDate"
                type="date"
                value-format="yyyy-MM-dd"
                placeholder="截止日期"
                clearable
                class="query-date-picker query-date-end"
              />
            </el-form-item>
            <el-form-item prop="financeCategoryIds" class="query-item-inline">
              <div class="query-select-wrapper more-search-select-wrap inv-category-multi">
                <SelectFinanceCategoryLow
                  v-model="queryParams.financeCategoryIds"
                  :multiple="true"
                  placeholder="财务分类"
                />
              </div>
            </el-form-item>
            <el-form-item prop="warehouseCategoryId" class="query-item-inline">
              <div class="query-select-wrapper more-search-select-wrap inv-category-multi">
                <SelectWarehouseCategory v-model="queryParams.warehouseCategoryId" placeholder="库房分类" />
              </div>
            </el-form-item>
            <el-form-item prop="isBilling" class="query-item-inline">
              <el-select v-model="queryParams.isBilling" placeholder="计费"
                         clearable class="more-search-short-select">
                <el-option label="是" value="1"/>
                <el-option label="否" value="0"/>
              </el-select>
            </el-form-item>
            <el-form-item prop="materialIsUse" class="query-item-inline">
              <el-select v-model="queryParams.materialIsUse" placeholder="产品档案" clearable class="more-search-short-select">
                <el-option
                  v-for="dict in dict.type.is_use_status"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
                />
              </el-select>
            </el-form-item>
            <el-form-item class="query-item-inline query-item-zero-stock">
              <el-button
                size="small"
                icon="el-icon-box"
                :class="showZeroStock ? 'spd-btn spd-btn--primary' : 'spd-btn spd-btn--secondary'"
                :type="showZeroStock ? 'primary' : 'default'"
                @click="toggleShowZeroStock"
              >零库存</el-button>
            </el-form-item>
            <div class="ctk-query-actions query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
              <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <el-row :gutter="0" class="list-toolbar ctk-list-toolbar">
      <div class="list-toolbar-left">
        <el-button
          type="warning"
          size="small"
          class="spd-btn"
          @click="handleExport"
        ><i class="el-icon-download"></i><span>导出</span></el-button>
        <el-button
          type="primary"
          size="small"
          class="spd-btn spd-btn--primary"
          @click="handlePrint"
        ><i class="el-icon-printer"></i><span>打印</span></el-button>
      </div>
      <div class="list-toolbar-right">
        <div
          class="toolbar-more-search"
          @mouseenter="onToolbarMoreEnter"
          @mouseleave="onToolbarMoreLeave"
        >
          <span class="more-search-label">更多检索</span>
          <el-select
            ref="toolbarMoreSelect"
            v-model="moreSearchTypes"
            multiple
            collapse-tags
            size="small"
            :popper-append-to-body="false"
            placeholder="选择检索条件（可多选）"
            class="more-search-type"
            @change="onMoreSearchTypesChange"
            @visible-change="onToolbarMoreVisibleChange"
          >
            <el-option
              v-for="opt in moreSearchOptions"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </el-select>
        </div>
        <el-button
          type="success"
          size="small"
          class="spd-btn"
          @click="saveMoreSearchDefaults"
        ><i class="el-icon-check"></i><span>保存查询条件</span></el-button>
        <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
        <el-tooltip class="item" effect="dark" content="显隐列" placement="top">
          <el-button size="small" circle icon="el-icon-menu" @click="openColumnDialog" />
        </el-tooltip>
      </div>
    </el-row>

    <!-- 显隐列 + 列宽 + 明细对齐：可拖动，避免挡住表格列；保存后按当前登录用户持久化 -->
    <FirstInventoryColumnDialog v-if="columnDialogVisible" />

    <div class="table-container" ref="tablePanel">
    <el-table
      ref="invDetailTable"
      class="inv-detail-main-table"
      :key="'inv-detail-table-' + tableColumnEpoch"
      v-loading="loading"
      :data="inventoryList"
      :row-key="getDetailRowKey"
      :row-class-name="invDetailRowClassName"
      :empty-text="inventoryEmptyText"
      @selection-change="handleSelectionChange"
      @row-dblclick="handleDetailRowDblclick"
      :height="tableHeight"
      border
      stripe
    >
      <el-table-column type="selection" width="48" align="center" header-align="center" class-name="inv-select-col col-serial-center"/>
      <template v-for="item in tableColumnItems">
        <el-table-column
          v-if="item.type === 'col' && Number(item.col.key) === 0"
          :key="'tc-' + tableColumnEpoch + '-0'"
          label="序号"
          class-name="inv-index-col col-serial-center"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span class="col-serial-center-text">{{ (queryParams.pageNum - 1) * queryParams.pageSize + scope.$index + 1 }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 1"
          :key="'tc-' + tableColumnEpoch + '-1'"
          label="产品编码"
          prop="material.code"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByMaterialCode"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 2"
          :key="'tc-' + tableColumnEpoch + '-2'"
          label="产品名称"
          prop="material.name"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByMaterialName"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 3"
          :key="'tc-' + tableColumnEpoch + '-3'"
          label="规格"
          prop="material.speci"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortBySpeci"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ (scope.row.material && scope.row.material.speci) || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 4"
          :key="'tc-' + tableColumnEpoch + '-4'"
          label="型号"
          prop="material.model"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByModel"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ (scope.row.material && scope.row.material.model) || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 5"
          :key="'tc-' + tableColumnEpoch + '-5'"
          label="生产厂家"
          prop="material.fdFactory.factoryName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByFactory"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ (scope.row.material && scope.row.material.fdFactory && scope.row.material.fdFactory.factoryName) || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 6"
          :key="'tc-' + tableColumnEpoch + '-6'"
          label="仓库"
          prop="warehouse.name"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByWarehouse"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 7"
          :key="'tc-' + tableColumnEpoch + '-7'"
          label="供应商"
          prop="supplier.name"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortBySupplier"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 8"
          :key="'tc-' + tableColumnEpoch + '-8'"
          label="单价"
          prop="unitPrice"
          label-class-name="col-header-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByUnitPrice"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.unitPrice">{{ scope.row.unitPrice | formatPrice }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 9"
          :key="'tc-' + tableColumnEpoch + '-9'"
          label="单位"
          label-class-name="col-header-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ (scope.row.material && scope.row.material.fdUnit && scope.row.material.fdUnit.unitName) || (scope.row.material && scope.row.material.unit && (scope.row.material.unit.unitName || scope.row.material.unit.name)) || (scope.row.material && scope.row.material.unitName) || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 10"
          :key="'tc-' + tableColumnEpoch + '-10'"
          label="库存数量"
          prop="qty"
          label-class-name="col-header-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByQty"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 11"
          :key="'tc-' + tableColumnEpoch + '-11'"
          label="金额"
          prop="amt"
          label-class-name="col-header-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByAmt"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.amt">{{ scope.row.amt | formatCurrency}}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 12"
          :key="'tc-' + tableColumnEpoch + '-12'"
          label="入库批次号"
          prop="batchNo"
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span class="batch-no-text">{{ scope.row.batchNo || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 29"
          :key="'tc-' + tableColumnEpoch + '-29'"
          label="阳光平台编码"
          prop="material.sunshineCode"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ (scope.row.material && scope.row.material.sunshineCode) || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 30"
          :key="'tc-' + tableColumnEpoch + '-30'"
          label="医保名称"
          prop="material.medicalName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'left'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ (scope.row.material && scope.row.material.medicalName) || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 31"
          :key="'tc-' + tableColumnEpoch + '-31'"
          label="医保编码"
          prop="material.medicalNo"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ (scope.row.material && scope.row.material.medicalNo) || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 13"
          :key="'tc-' + tableColumnEpoch + '-13'"
          label="批号"
          prop="materialNo"
          label-class-name="col-header-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="item.type === 'mainBarcode'"
          :key="'tc-' + tableColumnEpoch + '-mainBarcode'"
          label="主条码"
          align="center"
          header-align="center"
          prop="mainBarcode"
          width="140"
          show-overflow-tooltip
          resizable
        />
        <el-table-column
          v-else-if="item.type === 'subBarcode'"
          :key="'tc-' + tableColumnEpoch + '-subBarcode'"
          label="辅条码"
          align="center"
          header-align="center"
          prop="subBarcode"
          width="140"
          show-overflow-tooltip
          resizable
        />
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 14"
          :key="'tc-' + tableColumnEpoch + '-14'"
          label="生产日期"
          prop="beginTime"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ parseTime(scope.row.beginTime, '{y}-{m}-{d}') }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 15"
          :key="'tc-' + tableColumnEpoch + '-15'"
          label="有效期"
          prop="endTime"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ parseTime(scope.row.endTime, '{y}-{m}-{d}') }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 16"
          :key="'tc-' + tableColumnEpoch + '-16'"
          label="注册证号"
          prop="material.registerNo"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ scope.row.material && scope.row.material.registerNo ? scope.row.material.registerNo : '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 17"
          :key="'tc-' + tableColumnEpoch + '-17'"
          label="注册证有效期"
          prop="material.periodDate"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.material && scope.row.material.periodDate">{{ parseTime(scope.row.material.periodDate, '{y}-{m}-{d}') }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 18"
          :key="'tc-' + tableColumnEpoch + '-18'"
          label="计费"
          prop="material.isBilling"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span
              class="material-yn-btn"
              :class="isMaterialYesValue(scope.row.material && scope.row.material.isBilling) ? 'material-yn-btn--yes' : 'material-yn-btn--no'"
            >{{ isMaterialYesValue(scope.row.material && scope.row.material.isBilling) ? '是' : '否' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 25"
          :key="'tc-' + tableColumnEpoch + '-25'"
          label="集采"
          prop="material.isProcure"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span
              class="material-yn-btn"
              :class="isMaterialYesValue(scope.row.material && scope.row.material.isProcure) ? 'material-yn-btn--yes' : 'material-yn-btn--no'"
            >{{ isMaterialYesValue(scope.row.material && scope.row.material.isProcure) ? '是' : '否' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 26"
          :key="'tc-' + tableColumnEpoch + '-26'"
          label="临采"
          prop="material.isTemporaryPurchase"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span
              class="material-yn-btn"
              :class="isMaterialYesValue(scope.row.material && scope.row.material.isTemporaryPurchase) ? 'material-yn-btn--yes' : 'material-yn-btn--no'"
            >{{ isMaterialYesValue(scope.row.material && scope.row.material.isTemporaryPurchase) ? '是' : '否' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 27"
          :key="'tc-' + tableColumnEpoch + '-27'"
          label="阳采"
          prop="material.isSunshineProcurement"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span
              class="material-yn-btn"
              :class="isMaterialYesValue(scope.row.material && scope.row.material.isSunshineProcurement) ? 'material-yn-btn--yes' : 'material-yn-btn--no'"
            >{{ isMaterialYesValue(scope.row.material && scope.row.material.isSunshineProcurement) ? '是' : '否' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 28"
          :key="'tc-' + tableColumnEpoch + '-28'"
          label="重点监控"
          prop="material.isMonitor"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span
              class="material-yn-btn"
              :class="isMaterialYesValue(scope.row.material && scope.row.material.isMonitor) ? 'material-yn-btn--yes' : 'material-yn-btn--no'"
            >{{ isMaterialYesValue(scope.row.material && scope.row.material.isMonitor) ? '是' : '否' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 24"
          :key="'tc-' + tableColumnEpoch + '-24'"
          label="启用"
          prop="material.isUse"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span
              class="material-yn-btn"
              :class="isMaterialYesValue(scope.row.material && scope.row.material.isUse) ? 'material-yn-btn--yes' : 'material-yn-btn--no'"
            >{{ isMaterialYesValue(scope.row.material && scope.row.material.isUse) ? '是' : '否' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 19"
          :key="'tc-' + tableColumnEpoch + '-19'"
          label="入库单号"
          prop="receiptOrderNo"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 20"
          :key="'tc-' + tableColumnEpoch + '-20'"
          label="制单日期"
          prop="createTime"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.createTime">{{ parseTime(scope.row.createTime, '{y}-{m}-{d}') }}</span>
            <span v-else-if="scope.row.materialDate">{{ parseTime(scope.row.materialDate, '{y}-{m}-{d}') }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 21"
          :key="'tc-' + tableColumnEpoch + '-21'"
          label="制单人"
          prop="createrName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.createrName">{{ scope.row.createrName }}</span>
            <span v-else-if="scope.row.creater && scope.row.creater.nickName">{{ scope.row.creater.nickName }}</span>
            <span v-else-if="scope.row.creater && scope.row.creater.userName">{{ scope.row.creater.userName }}</span>
            <span v-else-if="scope.row.createBy">{{ scope.row.createBy }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 22"
          :key="'tc-' + tableColumnEpoch + '-22'"
          label="审核日期"
          prop="auditDate"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.auditDate">{{ parseTime(scope.row.auditDate, '{y}-{m}-{d}') }}</span>
            <span v-else-if="scope.row.warehouseDate">{{ parseTime(scope.row.warehouseDate, '{y}-{m}-{d}') }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="item.type === 'col' && Number(item.col.key) === 23"
          :key="'tc-' + tableColumnEpoch + '-23'"
          label="审核人"
          prop="auditPersonName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.auditPersonName">{{ scope.row.auditPersonName }}</span>
            <span v-else-if="scope.row.auditPerson && scope.row.auditPerson.nickName">{{ scope.row.auditPerson.nickName }}</span>
            <span v-else-if="scope.row.auditPerson && scope.row.auditPerson.userName">{{ scope.row.auditPerson.userName }}</span>
            <span v-else-if="scope.row.auditBy">{{ scope.row.auditBy }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
      </template>
      <el-table-column
        v-for="col in hisChargeItemColumnDefs"
        :key="'his-charge-' + col.key"
        :label="col.label"
        :min-width="col.width"
        align="center"
        show-overflow-tooltip
        resizable
        label-class-name="col-header-nowrap"
        class-name="col-header-nowrap"
      >
        <template slot-scope="scope">
          <span>{{ col.text(scope.row) }}</span>
        </template>
      </el-table-column>

    </el-table>
    </div>

    <div class="pagination-wrapper">
      <div class="pagination-summary">
        <span class="summary-label">合计：</span>总数量: <span class="summary-num">{{ totalInfo.totalQty != null ? totalInfo.totalQty : 0 }}</span>，总金额: <span class="summary-num">{{ (totalInfo.totalAmt != null ? totalInfo.totalAmt : 0) | formatCurrency }}</span>，当前页数量: <span class="summary-num">{{ pageTotalQty }}</span>，当前页金额: <span class="summary-num">{{ pageTotalAmtFormatted }}</span>
      </div>
      <div class="pagination-container">
        <pagination
          :total="total"
          :page.sync="queryParams.pageNum"
          :limit.sync="queryParams.pageSize"
          @pagination="getList"
        />
      </div>
    </div>

    <!-- A4 打印区（屏外，仅供 $print；按页拆分以便页码/本页小计） -->
    <div ref="inventoryPrintRef" class="inventory-detail-print-root">
      <div
        v-for="(page, pageIdx) in printPages"
        :key="'print-page-' + pageIdx"
        class="inv-print-page"
      >
        <div class="inv-print-head">
          <div class="inv-print-page-no">第{{ pageIdx + 1 }}/共{{ printPages.length }}页</div>
          <div class="inv-print-title">库存明细查询表({{ printTitleDate }})</div>
        </div>
        <table class="inv-print-table">
          <thead>
            <tr>
              <th class="col-idx">序号</th>
              <th class="col-wh">仓库</th>
              <th class="col-code">产品编码</th>
              <th class="col-name">产品名称</th>
              <th class="col-speci">规格</th>
              <th class="col-unit">单位</th>
              <th class="col-price">单价</th>
              <th class="col-qty">库存数量</th>
              <th class="col-amt">金额</th>
              <th class="col-date">生产日期</th>
              <th class="col-date">有效期</th>
              <th class="col-batch">批号</th>
              <th class="col-factory">生产厂家</th>
              <th class="col-supplier">供应商</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in page.items" :key="'print-row-' + item.serial">
              <td class="col-idx"><span class="cell-clip">{{ item.serial }}</span></td>
              <td class="col-wh"><span class="cell-clip">{{ (item.row.warehouse && item.row.warehouse.name) || '' }}</span></td>
              <td class="col-code"><span class="cell-clip">{{ (item.row.material && item.row.material.code) || '' }}</span></td>
              <td class="td-left col-name"><span class="cell-clip">{{ (item.row.material && item.row.material.name) || '' }}</span></td>
              <td class="td-left col-speci"><span class="cell-clip">{{ (item.row.material && item.row.material.speci) || '' }}</span></td>
              <td class="col-unit"><span class="cell-clip">{{ printUnitName(item.row) }}</span></td>
              <td class="td-left col-price"><span class="cell-clip">{{ printPrice(item.row.unitPrice) }}</span></td>
              <td class="td-left col-qty"><span class="cell-clip">{{ item.row.qty != null ? item.row.qty : '' }}</span></td>
              <td class="td-left col-amt"><span class="cell-clip">{{ printAmt(item.row.amt) }}</span></td>
              <td class="col-date"><span class="cell-clip">{{ printYmd(item.row.beginTime) }}</span></td>
              <td class="col-date"><span class="cell-clip">{{ printYmd(item.row.endTime) }}</span></td>
              <td class="col-batch"><span class="cell-clip">{{ item.row.materialNo || '' }}</span></td>
              <td class="td-left col-factory"><span class="cell-clip">{{ (item.row.material && item.row.material.fdFactory && item.row.material.fdFactory.factoryName) || '' }}</span></td>
              <td class="td-left col-supplier"><span class="cell-clip">{{ (item.row.supplier && item.row.supplier.name) || '' }}</span></td>
            </tr>
            <!-- 不足一页时用空行把表格框撑满 -->
            <tr v-for="n in page.emptyCount" :key="'print-empty-' + pageIdx + '-' + n" class="inv-print-empty-row">
              <td class="col-idx"><span class="cell-clip">&nbsp;</span></td>
              <td class="col-wh"><span class="cell-clip">&nbsp;</span></td>
              <td class="col-code"><span class="cell-clip">&nbsp;</span></td>
              <td class="col-name"><span class="cell-clip">&nbsp;</span></td>
              <td class="col-speci"><span class="cell-clip">&nbsp;</span></td>
              <td class="col-unit"><span class="cell-clip">&nbsp;</span></td>
              <td class="col-price"><span class="cell-clip">&nbsp;</span></td>
              <td class="col-qty"><span class="cell-clip">&nbsp;</span></td>
              <td class="col-amt"><span class="cell-clip">&nbsp;</span></td>
              <td class="col-date"><span class="cell-clip">&nbsp;</span></td>
              <td class="col-date"><span class="cell-clip">&nbsp;</span></td>
              <td class="col-batch"><span class="cell-clip">&nbsp;</span></td>
              <td class="col-factory"><span class="cell-clip">&nbsp;</span></td>
              <td class="col-supplier"><span class="cell-clip">&nbsp;</span></td>
            </tr>
            <!-- 小计 / 总合计：三列（标签 | 数量：值 | 金额：值） -->
            <tr class="inv-print-subtotal-row">
              <td colspan="4" class="td-left">小计:</td>
              <td colspan="4" class="td-left nowrap"><span class="cell-clip">数量：{{ page.qty }}</span></td>
              <td colspan="6" class="td-left nowrap"><span class="cell-clip">金额：{{ printAmt(page.amt) }}</span></td>
            </tr>
            <tr v-if="pageIdx === printPages.length - 1" class="inv-print-total-row">
              <td colspan="4" class="td-left">总合计:</td>
              <td colspan="4" class="td-left nowrap"><span class="cell-clip">数量：{{ printTotalQty }}</span></td>
              <td colspan="6" class="td-left nowrap"><span class="cell-clip">金额：{{ printAmt(printTotalAmt) }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

  </div>
</template>

<script>
import { listInventory } from "@/api/warehouse/inventory";
import { exportWarehouseInventoryDetailStyledXlsx } from "@/utils/departmentOutSummaryExport";
import { PRINT_FONT_EXTRA_STYLE } from "@/utils/printFont";
import { getUserUiConfig, saveUserUiConfig } from "@/api/system/userUiConfig";
import SelectWarehouse from "@/components/SelectModel/SelectWarehouse";
import SelectWarehouseCategory from "@/components/SelectModel/SelectWarehouseCategory";
import SelectFinanceCategoryLow from "@/components/SelectModel/SelectFinanceCategoryLow";
import RightToolbar from "@/components/RightToolbar";
import hisChargeItemTableColumnsMixin from "@/mixins/hisChargeItemTableColumns";
import { listWarehouse } from "@/api/foundation/warehouse";

/** 系统默认列宽/对齐/排序（与列设置「初始化」一致；间距以当前业务调优值为准） */
function createDefaultInventoryColumns() {
  return [
    { key: 0, label: '序号', visible: true, width: 58, align: 'center', sortable: false },
    { key: 1, label: '产品编码', visible: true, width: 105, align: 'left', sortable: true },
    { key: 2, label: '产品名称', visible: true, width: 150, align: 'left', sortable: true },
    { key: 3, label: '规格', visible: true, width: 140, align: 'left', sortable: true },
    { key: 4, label: '型号', visible: true, width: 90, align: 'center', sortable: true },
    { key: 5, label: '生产厂家', visible: true, width: 130, align: 'center', sortable: true },
    { key: 6, label: '仓库', visible: true, width: 90, align: 'center', sortable: true },
    { key: 7, label: '供应商', visible: true, width: 140, align: 'center', sortable: true },
    { key: 8, label: '单价', visible: true, width: 77, align: 'left', sortable: true },
    { key: 9, label: '单位', visible: true, width: 56, align: 'center', sortable: false },
    { key: 10, label: '库存数量', visible: true, width: 81, align: 'center', sortable: false },
    { key: 11, label: '金额', visible: true, width: 82, align: 'left', sortable: true },
    { key: 12, label: '入库批次号', visible: true, width: 180, align: 'center', sortable: false },
    { key: 29, label: '阳光平台编码', visible: true, width: 140, align: 'center', sortable: false },
    { key: 30, label: '医保名称', visible: true, width: 140, align: 'left', sortable: false },
    { key: 31, label: '医保编码', visible: true, width: 160, align: 'center', sortable: false },
    { key: 13, label: '批号', visible: true, width: 100, align: 'center', sortable: false },
    { key: 14, label: '生产日期', visible: true, width: 110, align: 'center', sortable: false },
    { key: 15, label: '有效期', visible: true, width: 110, align: 'center', sortable: false },
    { key: 16, label: '注册证号', visible: true, width: 150, align: 'center', sortable: false },
    { key: 17, label: '注册证有效期', visible: true, width: 120, align: 'center', sortable: false },
    { key: 18, label: '计费', visible: true, width: 55, align: 'center', sortable: false },
    { key: 25, label: '集采', visible: true, width: 55, align: 'center', sortable: false },
    { key: 26, label: '临采', visible: true, width: 55, align: 'center', sortable: false },
    { key: 27, label: '阳采', visible: true, width: 55, align: 'center', sortable: false },
    { key: 28, label: '重点监控', visible: true, width: 70, align: 'center', sortable: false },
    { key: 19, label: '入库单号', visible: true, width: 150, align: 'center', sortable: false },
    { key: 20, label: '制单日期', visible: true, width: 110, align: 'center', sortable: false },
    { key: 21, label: '制单人', visible: true, width: 90, align: 'center', sortable: false },
    { key: 22, label: '审核日期', visible: true, width: 110, align: 'center', sortable: false },
    { key: 23, label: '审核人', visible: true, width: 90, align: 'center', sortable: false },
    { key: 24, label: '启用', visible: true, width: 55, align: 'center', sortable: false }
  ];
}

/** 默认列顺序：序号 → 仓库 → 产品编码 → …；计费后接集采组；入库批次号后接阳光/医保 */
function createDefaultColumnOrder() {
  return [0, 6, 1, 2, 3, 9, 8, 10, 11, 13, 4, 5, 7, 12, 29, 30, 31, 14, 15, 16, 17, 18, 25, 26, 27, 28, 19, 20, 21, 22, 23, 24];
}

/** 旧列顺序补入新增列：12 后阳光/医保；18 后集采组 */
function insertMissingInventoryColumnKeys(orderKeys) {
  const list = Array.isArray(orderKeys) ? orderKeys.slice() : [];
  const has = (k) => list.some(x => String(x) === String(k));
  const insertAfter = (anchor, keys) => {
    const missing = keys.filter(k => !has(k));
    if (!missing.length) return;
    let idx = list.findIndex(x => String(x) === String(anchor));
    if (idx < 0) {
      list.push(...missing);
      return;
    }
    list.splice(idx + 1, 0, ...missing);
  };
  insertAfter(12, [29, 30, 31]);
  insertAfter(18, [25, 26, 27, 28]);
  return list;
}

export default {
  name: "firstInventory",
  dicts: ['is_use_status'],
  mixins: [hisChargeItemTableColumnsMixin],
  components: {
    SelectWarehouse,
    SelectWarehouseCategory,
    SelectFinanceCategoryLow,
    RightToolbar,
    FirstInventoryColumnDialog: () => import('./components/FirstInventoryColumnDialog')
  },
  data() {
    return {
      // 遮罩层
      loading: true,
      activeName: 'first',
      // 选中数组
      ids: [],
      selectedRowKeys: [],
      tableHeight: 400,
      toolbarMoreHover: false,
      toolbarMoreCloseTimer: null,
      // 非单个禁用
      single: true,
      // 非多个禁用
      multiple: true,
      // 显示搜索条件
      showSearch: true,
      // 总条数
      total: 0,
      // 库存明细表格数据
      inventoryList: [],
      /** 打印用全量明细（与当前查询条件一致） */
      printRows: [],
      printTitleDate: '',
      /** 每页明细行数（A4 纵向约 36 行 + 小计刚好） */
      printRowsPerPage: 36,
      totalInfo: {
        totalAmt: 0,
        totalQty: 0
      },
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        receiptOrderNo: null,
        materialId: null,
        warehouseId: null,
        materialName: null,
        materialSpeci: null,
        materialModel: null,
        supplierId: null,
        supplierKeyword: null,
        beginDate: null,
        endDate: null,
        batchNumber: null,
        materialNo: null,
        isBilling: null,
        warehouseCategoryId: null,
        financeCategoryIds: [],
        materialIsUse: null,
        hisChargeItemId: null,
        factoryKeyword: null,
        registerNo: null,
        createrName: null
      },
      // 表单参数
      form: {},
      // 表格列显隐/列宽/明细对齐/顺序（key 稳定；表头固定居中）
      columns: createDefaultInventoryColumns(),
      columnOrder: createDefaultColumnOrder(),
      tableColumnEpoch: 0,
      // 表单校验
      rules: {
      },
      columnDialogVisible: false,
      /** 列设置弹窗：当前点选行（用于上移/下移） */
      columnActiveKey: null,
      columnConfigKey: 'inventory_first_detail_columns',
      /** 是否显示零库存明细（默认不显示） */
      showZeroStock: false,
      moreSearchTypes: [],
      moreSearchKeywords: {},
      moreSearchOptions: [
        { value: "receiptOrderNo", label: "单号" },
        { value: "warehouse", label: "仓库" },
        { value: "materialName", label: "产品名称" },
        { value: "materialSpeci", label: "规格" },
        { value: "materialModel", label: "型号" },
        { value: "factoryKeyword", label: "生产厂家" },
        { value: "registerNo", label: "注册证号" },
        { value: "createrName", label: "制单人" },
        { value: "hisChargeItemId", label: "收费项目ID" },
        { value: "batchNumber", label: "生产批号" }
      ]
    };
  },
  computed: {
    moreSearchStorageKey() {
      return "spd.warehouse.inventory.first.moreSearchTypes";
    },
    builtInMoreSearchDefaults() {
      // 与出/退库明细首行一致：默认带出「产品」检索框
      return ['materialName'];
    },
    /** 按 columnOrder 排序后的列 */
    orderedColumns() {
      const map = {};
      (this.columns || []).forEach(c => { map[String(c.key)] = c; });
      const order = (this.columnOrder && this.columnOrder.length)
        ? this.columnOrder
        : createDefaultColumnOrder();
      const list = [];
      order.forEach(k => {
        const c = map[String(k)];
        if (c) list.push(c);
      });
      (this.columns || []).forEach(c => {
        if (!list.some(x => String(x.key) === String(c.key))) list.push(c);
      });
      return list;
    },
    /** 显示列（按顺序） */
    visibleColumnList() {
      return this.orderedColumns.filter(c => c.visible);
    },
    canMoveColumnUp() {
      if (!this.columnActiveKey) return false;
      const list = this.orderedColumns;
      return list.findIndex(c => String(c.key) === this.columnActiveKey) > 0;
    },
    canMoveColumnDown() {
      if (!this.columnActiveKey) return false;
      const list = this.orderedColumns;
      const i = list.findIndex(c => String(c.key) === this.columnActiveKey);
      return i >= 0 && i < list.length - 1;
    },
    /** 表格渲染项（计费及集采组后固定插入主/辅条码） */
    tableColumnItems() {
      const items = [];
      const ynGroup = [18, 25, 26, 27, 28];
      const visibleKeys = (this.orderedColumns || [])
        .filter(c => c.visible)
        .map(c => Number(c.key));
      let barcodeAfterKey = 18;
      ynGroup.forEach(k => {
        if (visibleKeys.includes(k)) barcodeAfterKey = k;
      });
      this.orderedColumns.forEach(col => {
        if (col.visible) {
          items.push({ type: 'col', col });
        }
        if (col.visible && Number(col.key) === barcodeAfterKey) {
          items.push({ type: 'mainBarcode' });
          items.push({ type: 'subBarcode' });
        }
      });
      return items;
    },
    /** 当前页数量合计 */
    pageTotalQty() {
      return (this.inventoryList || []).reduce((s, r) => s + Number(r.qty || 0), 0);
    },
    /** 当前页金额合计（格式化） */
    pageTotalAmtFormatted() {
      const amt = (this.inventoryList || []).reduce((s, r) => s + Number(r.amt || 0), 0);
      return this.$options.filters && this.$options.filters.formatCurrency
        ? this.$options.filters.formatCurrency(amt)
        : String(this.formatAmount(amt));
    },
    inventoryEmptyText() {
      if (this.loading) {
        return "加载中…";
      }
      if (this.queryParams.warehouseId && !this.showZeroStock) {
        return "该仓库当前无可用库存（数量>0）；可点「零库存」看零数量明细，或到「科室库存查询」查看已出到科室的库存";
      }
      if (this.queryParams.warehouseId && this.showZeroStock) {
        return "该仓库无库存明细";
      }
      return "暂无数据";
    },
    printTotalQty() {
      return (this.printRows || []).reduce((s, r) => s + Number(r.qty || 0), 0);
    },
    printTotalAmt() {
      return (this.printRows || []).reduce((s, r) => s + Number(r.amt || 0), 0);
    },
    /** 打印分页：含序号、空行填充（末页不补空行，小计紧贴最后一条数据）、本页小计 */
    printPages() {
      const rows = this.printRows || [];
      const size = Math.max(1, Number(this.printRowsPerPage) || 36);
      const pages = [];
      for (let i = 0; i < rows.length; i += size) {
        const chunk = rows.slice(i, i + size);
        const items = chunk.map((row, j) => ({
          row,
          serial: i + j + 1
        }));
        const isLast = i + size >= rows.length;
        pages.push({
          items,
          // 中间页不足 36 行时用空行撑满；末页不补空行，小计紧跟最后一条数据
          emptyCount: isLast ? 0 : Math.max(0, size - chunk.length),
          qty: chunk.reduce((s, r) => s + Number(r.qty || 0), 0),
          amt: chunk.reduce((s, r) => s + Number(r.amt || 0), 0)
        });
      }
      return pages;
    },
  },
  created() {
    this.moreSearchTypes = this.loadMoreSearchDefaults();
    this.onMoreSearchTypesChange(this.moreSearchTypes);
    this.loadUserColumnConfig().finally(() => {
      this.getList();
    });
  },
  mounted() {
    listWarehouse().then((res) => {
      this.restaurants = res.rows;
    });
    this.$nextTick(() => {
      this.updateTableHeight();
      setTimeout(() => this.updateTableHeight(), 80);
    });
    window.addEventListener('resize', this.updateTableHeight);
  },
  activated() {
    this.$nextTick(() => this.updateTableHeight());
  },
  beforeDestroy() {
    this.clearToolbarMoreCloseTimer();
    window.removeEventListener('resize', this.updateTableHeight);
  },
  watch: {
    showSearch() {
      this.$nextTick(() => this.updateTableHeight());
    }
  },
  methods: {
    updateTableHeight() {
      this.$nextTick(() => {
        const panel = this.$refs.tablePanel;
        if (!panel) return;
        const h = Math.floor(panel.clientHeight);
        if (h > 120) {
          this.tableHeight = h;
          this.$nextTick(() => {
            if (this.$refs.invDetailTable && this.$refs.invDetailTable.doLayout) {
              this.$refs.invDetailTable.doLayout();
            }
          });
        }
      });
    },
    openColumnDialog() {
      this.columnActiveKey = null;
      this.columnDialogVisible = true;
    },
    /** 点击行：选中以便上移/下移 */
    selectColumnRow(key) {
      const k = String(key);
      this.columnActiveKey = this.columnActiveKey === k ? null : k;
    },
    setColumnVisible(key, val) {
      const col = this.columns.find(c => String(c.key) === String(key));
      if (!col) return;
      col.visible = !!val;
    },
    setColumnSortable(key, val) {
      const col = this.columns.find(c => String(c.key) === String(key));
      if (!col) return;
      col.sortable = !!val;
      this.refreshTableColumns();
    },
    /** 在全部列中上移/下移选中行（delta: -1 上移, 1 下移） */
    moveColumn(delta) {
      const key = this.columnActiveKey;
      if (!key) return;
      const list = this.orderedColumns;
      const i = list.findIndex(c => String(c.key) === key);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= list.length) return;
      const keyA = String(list[i].key);
      const keyB = String(list[j].key);
      const order = (this.columnOrder && this.columnOrder.length)
        ? this.columnOrder.slice()
        : createDefaultColumnOrder();
      const ia = order.findIndex(k => String(k) === keyA);
      const ib = order.findIndex(k => String(k) === keyB);
      if (ia < 0 || ib < 0) return;
      const tmp = order[ia];
      order[ia] = order[ib];
      order[ib] = tmp;
      this.columnOrder = order;
      this.tableColumnEpoch += 1;
    },
    setColumnWidth(key, val) {
      const col = this.columns.find(c => String(c.key) === String(key));
      if (!col) return;
      const n = Number(val);
      col.width = Number.isFinite(n) ? Math.min(800, Math.max(40, Math.round(n))) : 120;
    },
    setColumnAlign(key, val) {
      const col = this.columns.find(c => String(c.key) === String(key));
      if (!col) return;
      col.align = (val === 'left' || val === 'right' || val === 'center') ? val : 'center';
    },
    refreshTableColumns() {
      this.tableColumnEpoch += 1;
      this.$nextTick(() => {
        if (this.$refs.invDetailTable && this.$refs.invDetailTable.doLayout) {
          this.$refs.invDetailTable.doLayout();
        }
      });
    },
    loadUserColumnConfig() {
      return getUserUiConfig(this.columnConfigKey)
        .then(res => {
          const payload = res && res.data;
          const val = payload && payload.configValue;
          if (!val || String(val).trim() === '') return;
          try {
            const o = typeof val === 'string' ? JSON.parse(val) : val;
            const hidden = o.hiddenKeys || [];
            const hiddenSet = new Set(hidden.map(k => String(k)));
            const widths = o.widths || {};
            const aligns = o.aligns || {};
            const sortables = o.sortables || {};
            const hasSortables = o.sortables != null;
            this.columns.forEach(c => {
              c.visible = !hiddenSet.has(String(c.key));
              const w = widths[String(c.key)];
              if (w != null && w !== '') {
                const n = Number(w);
                if (Number.isFinite(n) && n >= 40) {
                  c.width = Math.min(800, Math.round(n));
                }
              }
              const a = aligns[String(c.key)];
              if (a === 'left' || a === 'right' || a === 'center') {
                c.align = a;
              } else if (!c.align) {
                c.align = 'center';
              }
              if (hasSortables) {
                const s = sortables[String(c.key)];
                c.sortable = s === true || s === 'true' || s === 1 || s === '1';
              } else if (c.sortable == null) {
                c.sortable = false;
              }
            });
            const orderKeys = o.orderKeys;
            if (Array.isArray(orderKeys) && orderKeys.length) {
              const valid = new Set(this.columns.map(c => String(c.key)));
              const seen = new Set();
              const next = [];
              insertMissingInventoryColumnKeys(orderKeys).forEach(k => {
                const s = String(k);
                if (!valid.has(s) || seen.has(s)) return;
                seen.add(s);
                const n = Number(k);
                next.push(Number.isFinite(n) ? n : k);
              });
              this.columns.forEach(c => {
                const s = String(c.key);
                if (!seen.has(s)) {
                  seen.add(s);
                  next.push(c.key);
                }
              });
              this.columnOrder = next;
            } else {
              this.columnOrder = insertMissingInventoryColumnKeys(this.columnOrder);
            }
            this.refreshTableColumns();
          } catch (e) {
            console.warn('loadUserColumnConfig', e);
          }
        })
        .catch(() => {});
    },
    saveColumnConfig() {
      const hiddenKeys = this.columns.filter(c => !c.visible).map(c => c.key);
      const widths = {};
      const aligns = {};
      const sortables = {};
      this.columns.forEach(c => {
        widths[String(c.key)] = Number(c.width) || 120;
        aligns[String(c.key)] = c.align || 'center';
        sortables[String(c.key)] = !!c.sortable;
      });
      const orderKeys = (this.columnOrder && this.columnOrder.length)
        ? this.columnOrder.slice()
        : createDefaultColumnOrder();
      saveUserUiConfig({
        configKey: this.columnConfigKey,
        configValue: JSON.stringify({ hiddenKeys, widths, aligns, sortables, orderKeys })
      }).then(() => {
        this.$modal.msgSuccess('保存成功');
        this.columnDialogVisible = false;
        this.refreshTableColumns();
      }).catch((err) => {
        const m = (err && err.message) ? String(err.message) : '';
        if (m.includes('404')) {
          this.$modal.msgError('保存失败（404）：服务器上还没有「用户界面配置」接口。请先重新编译并部署最新 spd-admin；再在数据库执行脚本 spd/sql/create_sys_user_ui_config.sql。仅执行建表不能消除 404。');
        } else if (m.includes('500')) {
          this.$modal.msgError('保存失败：可能是未建表。请在数据库执行 spd/sql/create_sys_user_ui_config.sql 后重试。');
        } else {
          this.$modal.msgError(m ? `保存失败：${m}` : '保存失败，请检查网络或稍后重试');
        }
      });
    },
    /** 初始化：恢复系统默认列宽/对齐/顺序（当前列间距配置），并清除本账号已保存的个性化配置；弹窗保持打开便于核对 */
    initColumnConfig() {
      this.columns = createDefaultInventoryColumns();
      this.columnOrder = createDefaultColumnOrder();
      this.columnActiveKey = null;
      this.refreshTableColumns();
      saveUserUiConfig({
        configKey: this.columnConfigKey,
        configValue: ''
      }).then(() => {
        this.$modal.msgSuccess('已初始化为当前列间距默认配置');
      }).catch(() => {
        this.$modal.msgSuccess('已初始化为当前列间距默认配置（本地）');
      });
    },
    /** 表头排序：字符串列 */
    sortByStr(a, b, getVal) {
      const va = (getVal(a) || '').toString().trim();
      const vb = (getVal(b) || '').toString().trim();
      return va.localeCompare(vb, 'zh-CN');
    },
    /** 表头排序：数值列 */
    sortByNum(a, b, prop) {
      const va = Number(a[prop]);
      const vb = Number(b[prop]);
      if (isNaN(va) && isNaN(vb)) return 0;
      if (isNaN(va)) return 1;
      if (isNaN(vb)) return -1;
      return va - vb;
    },
    sortByMaterialCode(a, b) { return this.sortByStr(a, b, r => (r.material && r.material.code) || ''); },
    sortByMaterialName(a, b) { return this.sortByStr(a, b, r => (r.material && r.material.name) || ''); },
    sortBySpeci(a, b) { return this.sortByStr(a, b, r => (r.material && r.material.speci) || ''); },
    sortByModel(a, b) { return this.sortByStr(a, b, r => (r.material && r.material.model) || ''); },
    sortByFactory(a, b) { return this.sortByStr(a, b, r => this.factoryDisplay(r) || ''); },
    /** 生产厂家：库存行 factory_id 与耗材档案厂家合并展示 */
    factoryDisplay(row) {
      const m = row && row.material;
      const fromMat = m && m.fdFactory && m.fdFactory.factoryName;
      return fromMat || '--';
    },
    sortByWarehouse(a, b) { return this.sortByStr(a, b, r => (r.warehouse && r.warehouse.name) || ''); },
    sortBySupplier(a, b) { return this.sortByStr(a, b, r => (r.supplier && r.supplier.name) || ''); },
    sortByUnitPrice(a, b) { return this.sortByNum(a, b, 'unitPrice'); },
    sortByQty(a, b) { return this.sortByNum(a, b, 'qty'); },
    sortByAmt(a, b) { return this.sortByNum(a, b, 'amt'); },
    /** 与耗材产品档案一致：是否/启用类字段为「是」（值为 1） */
    isMaterialYesValue(val) {
      return val === '1' || val === 1;
    },
    querySearchAsync(queryString, cb) {
      const res = this.restaurants;
      if(res.length>0) {
        res.forEach(item => {
          item.value = item.name;
        })
      }

      let results = res.filter(item => {
        return item.value.toLowerCase().indexOf(queryString.toLowerCase()) !== -1;
      })
      cb(results);
    },
    buildListQueryParams(extra = {}) {
      const params = { ...this.queryParams, ...extra };
      if (this.showZeroStock) {
        params.onlyZeroQty = true;
        delete params.excludeZeroQty;
      } else {
        params.excludeZeroQty = true;
        delete params.onlyZeroQty;
      }
      params.receiptOrderNo = null;
      params.supplierId = null;
      params.materialName = null;
      params.materialSpeci = null;
      params.materialModel = null;
      params.hisChargeItemId = null;
      params.batchNumber = null;
      params.factoryKeyword = null;
      params.registerNo = null;
      params.createrName = null;
      // 供应商固定首行
      const supplierKw = params.supplierKeyword != null ? String(params.supplierKeyword).trim() : '';
      params.supplierKeyword = supplierKw || null;
      const types = this.moreSearchTypes || [];
      if (!types.includes('warehouse')) {
        params.warehouseId = null;
      }
      types.forEach(t => {
        if (t === 'warehouse' || t === 'supplier') {
          return;
        }
        const raw = this.moreSearchKeywords[t];
        const kw = raw != null ? String(raw).trim() : '';
        if (!kw) {
          return;
        }
        switch (t) {
          case 'receiptOrderNo':
            params.receiptOrderNo = kw;
            break;
          case 'materialName':
            params.materialName = kw;
            break;
          case 'materialSpeci':
            params.materialSpeci = kw;
            break;
          case 'materialModel':
            params.materialModel = kw;
            break;
          case 'factoryKeyword':
            params.factoryKeyword = kw;
            break;
          case 'registerNo':
            params.registerNo = kw;
            break;
          case 'createrName':
            params.createrName = kw;
            break;
          case 'hisChargeItemId':
            params.hisChargeItemId = kw;
            break;
          case 'batchNumber':
            params.batchNumber = kw;
            break;
          default:
            break;
        }
      });
      // 兜底：输入框有值但 types 偶发未带上时仍传厂家条件
      if (!params.factoryKeyword) {
        const fb = this.moreSearchKeywords && this.moreSearchKeywords.factoryKeyword;
        const fbKw = fb != null ? String(fb).trim() : '';
        if (fbKw) {
          params.factoryKeyword = fbKw;
        }
      }
      if (Array.isArray(params.financeCategoryIds) && params.financeCategoryIds.length === 0) {
        params.financeCategoryIds = null;
      }
      Object.keys(params).forEach(key => {
        if (params[key] === '') {
          params[key] = null;
        }
      });
      return params;
    },
    loadMoreSearchDefaults() {
      const bar = this.$refs.moreSearchBar;
      let list = [];
      if (bar && typeof bar.loadDefaults === "function") {
        list = bar.loadDefaults() || [];
      } else {
        const fallback = this.builtInMoreSearchDefaults.slice();
        try {
          const raw = localStorage.getItem(this.moreSearchStorageKey);
          if (!raw) return fallback;
          const parsed = JSON.parse(raw);
          if (!Array.isArray(parsed)) return fallback;
          const allow = new Set(this.moreSearchOptions.map(o => o.value));
          const cleaned = parsed.filter(v => allow.has(v));
          list = cleaned.length ? cleaned : fallback;
        } catch (e) {
          return fallback;
        }
      }
      return (list || []).filter(v => v !== 'supplier');
    },
    onMoreSearchTypesChange(val) {
      const set = new Set((val || []).filter(v => v !== 'supplier'));
      if (!set.has('warehouse')) {
        this.queryParams.warehouseId = null;
      }
      Object.keys(this.moreSearchKeywords).forEach(k => {
        if (!set.has(k) || k === 'supplier') {
          this.$delete(this.moreSearchKeywords, k);
        }
      });
      Array.from(set).forEach(k => {
        if (k === 'warehouse') {
          return;
        }
        if (!Object.prototype.hasOwnProperty.call(this.moreSearchKeywords, k)) {
          this.$set(this.moreSearchKeywords, k, '');
        }
      });
    },
    moreSearchTypeLabel(t) {
      const map = {
        receiptOrderNo: '单号',
        warehouse: '仓库',
        materialName: '产品名称',
        materialSpeci: '规格',
        materialModel: '型号',
        factoryKeyword: '生产厂家',
        registerNo: '注册证号',
        createrName: '制单人',
        hisChargeItemId: '收费项目ID',
        batchNumber: '生产批号'
      };
      return map[t] || t;
    },
    moreSearchPlaceholderFor(t) {
      const map = {
        receiptOrderNo: '入库单号',
        materialName: '产品编码/名称/简码',
        materialSpeci: '规格',
        materialModel: '型号',
        factoryKeyword: '生产厂家',
        registerNo: '注册证号',
        createrName: '制单人',
        hisChargeItemId: '收费项目ID',
        batchNumber: '生产批号'
      };
      return map[t] || '请输入关键字';
    },
    saveMoreSearchDefaults() {
      const bar = this.$refs.moreSearchBar;
      if (bar && typeof bar.saveDefaults === 'function') {
        bar.saveDefaults();
      }
    },
    clearToolbarMoreCloseTimer() {
      if (this.toolbarMoreCloseTimer) {
        clearTimeout(this.toolbarMoreCloseTimer);
        this.toolbarMoreCloseTimer = null;
      }
    },
    setToolbarMoreVisible(visible) {
      const sel = this.$refs.toolbarMoreSelect;
      if (!sel) return;
      if (sel.visible === visible) return;
      sel.visible = visible;
      if (!visible && typeof sel.blur === 'function') {
        sel.blur();
      }
    },
    onToolbarMoreEnter() {
      this.toolbarMoreHover = true;
      this.clearToolbarMoreCloseTimer();
      this.setToolbarMoreVisible(true);
    },
    onToolbarMoreLeave() {
      this.toolbarMoreHover = false;
      this.clearToolbarMoreCloseTimer();
      this.toolbarMoreCloseTimer = setTimeout(() => {
        if (!this.toolbarMoreHover) {
          this.setToolbarMoreVisible(false);
        }
      }, 280);
    },
    onToolbarMoreVisibleChange(visible) {
      if (!visible) {
        this.toolbarMoreHover = false;
      }
    },
    toggleShowZeroStock() {
      this.showZeroStock = !this.showZeroStock;
      this.handleQuery();
    },
    /** 查询库存明细列表（默认按耗材品名排序，同品名相邻便于查找） */
    getList() {
      this.loading = true;
      listInventory(this.buildListQueryParams()).then(response => {
        this.inventoryList = (response.rows || []).map((item, idx) => {
          const pageBase = ((this.queryParams.pageNum || 1) - 1) * (this.queryParams.pageSize || 10);
          return {
            ...item,
            _rowKey: `${pageBase + idx}_${item.id || ''}_${(item.material && item.material.code) || ''}_${item.batchNo || ''}`
          };
        });
        this.total = response.total;
        this.totalInfo = response.totalInfo || { totalAmt: 0, totalQty: 0, subTotalAmt: 0, subTotalQty: 0 };
        this.selectedRowKeys = [];
        this.ids = [];
        this.loading = false;
        this.$nextTick(() => this.updateTableHeight());
      }).catch(() => {
        this.inventoryList = [];
        this.total = 0;
        this.selectedRowKeys = [];
        this.ids = [];
        this.loading = false;
      });
    },
    getDetailRowKey(row) {
      return (row && row._rowKey) || (row && row.id) || '';
    },
    invDetailRowClassName({ row }) {
      const key = this.getDetailRowKey(row);
      if (key && this.selectedRowKeys.indexOf(key) !== -1) {
        return 'inv-row-selected';
      }
      return '';
    },
    /** 双击行其他列：未选中则勾选，已选中则取消 */
    handleDetailRowDblclick(row) {
      const table = this.$refs.invDetailTable;
      if (!table || !row) return;
      const key = this.getDetailRowKey(row);
      const storeSelection = (table.store && table.store.states && table.store.states.selection) || table.selection || [];
      const selected = !!(key && (
        this.selectedRowKeys.indexOf(key) !== -1 ||
        storeSelection.some(r => this.getDetailRowKey(r) === key)
      ));
      table.toggleRowSelection(row, !selected);
    },

    // 取消按钮
    cancel() {
      this.open = false;
      this.reset();
    },
    // 表单重置
    reset() {
      this.form = {
        id: null,
        receiptOrderNo: null,
        materialId: null,
        warehouseId: null,
        supplierId: null,
        beginDate: null,
        endDate: null,
        batchNumber: null,
        materialNo: null,
        isBilling: null,
        warehouseCategoryId: null
      };
      this.resetForm("form");
    },
    /** 搜索按钮操作 */
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    /** 重置按钮操作 */
    resetQuery() {
      this.resetForm("queryForm");
      this.queryParams.receiptOrderNo = null;
      this.queryParams.materialName = null;
      this.queryParams.materialSpeci = null;
      this.queryParams.materialModel = null;
      this.queryParams.supplierId = null;
      this.queryParams.supplierKeyword = null;
      this.queryParams.warehouseId = null;
      this.queryParams.hisChargeItemId = null;
      this.queryParams.warehouseCategoryId = null;
      this.queryParams.financeCategoryIds = [];
      this.queryParams.beginDate = null;
      this.queryParams.endDate = null;
      this.queryParams.isBilling = null;
      this.queryParams.materialIsUse = null;
      this.queryParams.batchNumber = null;
      this.queryParams.factoryKeyword = null;
      this.queryParams.registerNo = null;
      this.queryParams.createrName = null;
      this.showZeroStock = false;
      this.moreSearchTypes = this.loadMoreSearchDefaults();
      this.moreSearchKeywords = {};
      this.onMoreSearchTypesChange(this.moreSearchTypes);
      this.handleQuery();
    },
    // 多选框选中数据
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.id)
      this.single = selection.length!==1
      this.multiple = !selection.length
      this.selectedRowKeys = (selection || []).map(row => this.getDetailRowKey(row))
    },
    /** 导出：与出/退库汇总(供应商)相同版式（xlsx、宋体、标题、表头加粗、空行、合计红色） */
    async handleExport() {
      const requestParams = this.buildListQueryParams({
        pageNum: 1,
        pageSize: 10000,
      });
      this.loading = true;
      try {
        const response = await listInventory(requestParams);
        const rows = response.rows || [];
        if (!rows.length) {
          this.$message && this.$message.warning('暂无数据可导出');
          return;
        }
        const now = new Date();
        const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
        await exportWarehouseInventoryDetailStyledXlsx({
          rows,
          beginDate: this.queryParams.beginDate || '',
          endDate: this.queryParams.endDate || this.queryParams.beginDate || '',
          fileName: `库存明细查询表${dateStr}.xlsx`,
        });
      } catch (e) {
        console.error(e);
        this.$message && this.$message.error('导出失败，请稍后重试');
      } finally {
        this.loading = false;
      }
    },
    /** 打印当前查询条件下全部明细（指定列，A4 纵向） */
    async handlePrint() {
      const requestParams = this.buildListQueryParams({
        pageNum: 1,
        pageSize: 100000,
      });
      this.loading = true;
      try {
        const response = await listInventory(requestParams);
        const rows = response.rows || [];
        if (!rows.length) {
          this.$message && this.$message.warning('暂无数据可打印');
          return;
        }
        const now = new Date();
        this.printTitleDate = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
        this.printRows = rows;
        await this.$nextTick();
        const el = this.$refs.inventoryPrintRef;
        if (!el) {
          this.$message && this.$message.error('打印区域未就绪');
          return;
        }
        // 不锁定纸张方向：仅设边距，Chrome 打印对话框可选手动纵向/横向
        this.$print(el, {
          injectPageSize: false,
          pageMargin: '6mm',
          waitForAssets: true,
          beforePrintDelay: 360,
          extraStyle: PRINT_FONT_EXTRA_STYLE +
            /* size:auto 覆盖其它页拷贝进来的 landscape，恢复「方向」选项 */
            '@page{size:auto!important;margin:6mm!important}' +
            '@media print{@page{size:auto!important;margin:6mm!important}}' +
            'html,body{margin:0!important;padding:0!important;background:#fff!important;color:#000!important;width:auto!important}' +
            '.inventory-detail-print-root{position:static!important;left:auto!important;top:auto!important;width:100%!important;max-width:100%!important;height:auto!important;overflow:visible!important;background:#fff!important}' +
            '.inv-print-page{width:100%;color:#000;box-sizing:border-box;page-break-after:always;break-after:page}' +
            '.inv-print-page:last-child{page-break-after:auto;break-after:auto}' +
            '.inv-print-head{position:relative;margin:0 0 6px;min-height:28px}' +
            '.inv-print-page-no{position:absolute;right:0;top:0;font-size:11px;line-height:1.4;font-weight:400}' +
            '.inv-print-title{text-align:center;font-size:14px;font-weight:700;margin:0;line-height:1.6;padding:4px 48px 0}' +
            '.inv-print-table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:8px;border:0.15pt solid #bbb}' +
            '.inv-print-table th,.inv-print-table td{border:0.15pt solid #bbb;padding:3px 2px;vertical-align:middle;word-break:break-all}' +
            /* 表头：#00B0F0 底 + 白字；打印保留背景色 */
            '.inv-print-table th{font-weight:700;text-align:center;background:#00B0F0!important;color:#fff!important;-webkit-print-color-adjust:exact;print-color-adjust:exact;padding:6px 2px;line-height:1.45;height:28px}' +
            '.inv-print-table td{text-align:center;color:#000}' +
            '.inv-print-table td.td-left{text-align:left}' +
            '.inv-print-table tbody td .cell-clip{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-height:1.25;max-height:2.5em;overflow:hidden;word-break:break-all}' +
            '.inv-print-table .col-idx{width:3%}' +
            '.inv-print-table .col-wh{width:6%}' +
            '.inv-print-table .col-code{width:8%}' +
            '.inv-print-table .col-name{width:14%}' +
            '.inv-print-table .col-speci{width:10%}' +
            '.inv-print-table .col-unit{width:3.5%}' +
            '.inv-print-table .col-price{width:5%}' +
            '.inv-print-table .col-qty{width:5%}' +
            '.inv-print-table .col-amt{width:5.5%}' +
            '.inv-print-table .col-date{width:7%}' +
            '.inv-print-table .col-batch{width:6%}' +
            '.inv-print-table .col-factory{width:10%}' +
            '.inv-print-table .col-supplier{width:10%}' +
            '.inv-print-table th.col-price,.inv-print-table th.col-qty,.inv-print-table th.col-amt{text-align:center}' +
            '.inv-print-table td.col-price,.inv-print-table td.col-qty,.inv-print-table td.col-amt{text-align:left}' +
            '.inv-print-table .inv-print-empty-row td{height:22px}' +
            '.inv-print-table .inv-print-subtotal-row td,.inv-print-table .inv-print-total-row td{font-weight:700}' +
            '.inv-print-table .inv-print-subtotal-row td.nowrap,.inv-print-table .inv-print-total-row td.nowrap{white-space:nowrap}' +
            '.inv-print-table .inv-print-subtotal-row td .cell-clip,.inv-print-table .inv-print-total-row td .cell-clip{-webkit-line-clamp:unset;max-height:none;overflow:visible;display:block;white-space:nowrap}'
        });
      } catch (e) {
        console.error(e);
        this.$message && this.$message.error('打印失败，请稍后重试');
      } finally {
        this.loading = false;
      }
    },
    printUnitName(row) {
      const m = row && row.material ? row.material : null;
      if (!m) return '';
      return (m.fdUnit && m.fdUnit.unitName) ||
        (m.unit && (m.unit.unitName || m.unit.name)) ||
        m.unitName ||
        '';
    },
    printYmd(val) {
      if (!val) return '';
      return this.parseTime ? this.parseTime(val, '{y}-{m}-{d}') : String(val).slice(0, 10);
    },
    printPrice(val) {
      if (val == null || val === '') return '';
      if (this.$options.filters && this.$options.filters.formatPrice) {
        return this.$options.filters.formatPrice(val);
      }
      return String(val);
    },
    printAmt(val) {
      if (val == null || val === '') return '';
      if (this.$options.filters && this.$options.filters.formatCurrency) {
        return this.$options.filters.formatCurrency(val);
      }
      return String(val);
    },
  }

};
</script>

<style>
/* 取消内层左右 padding；高度由外层 flex 分配，勿再套 100vh */
.app-container.first-inventory-page {
  padding-top: 0 !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
  padding-bottom: 0 !important;
  display: flex;
  flex-direction: column;
  height: 100% !important;
  max-height: 100% !important;
  min-height: 0 !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
}

/* 列设置说明：挂到 body，需非 scoped */
.column-dialog-help-tooltip {
  max-width: 380px !important;
}
.column-dialog-help-tooltip .column-dialog-help-content {
  max-width: 360px;
  font-size: 13px;
  line-height: 1.5;
  color: #f56c6c;
}

/* 列设置弹窗：append-to-body + 可拖动，样式需非 scoped */
.inventory-column-dialog {
  max-height: 90vh;
  display: flex;
  flex-direction: column;
}
.inventory-column-dialog .el-dialog__header {
  cursor: move;
  padding: 12px 16px 8px;
}
.inventory-column-dialog .el-dialog__body {
  flex: 0 1 auto;
  overflow: auto;
  padding: 8px 16px 4px;
  max-height: calc(90vh - 140px);
}
.inventory-column-dialog .el-dialog__footer {
  padding: 10px 16px 14px;
}
.inventory-column-dialog .column-dialog-footer {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}
.inventory-column-dialog .column-dialog-footer .el-button {
  margin: 0 !important;
  min-width: 96px;
}
/* 无遮罩时弹窗仍浮在表格之上 */
.el-dialog__wrapper:has(> .inventory-column-dialog) {
  pointer-events: none;
}
.el-dialog__wrapper:has(> .inventory-column-dialog) .inventory-column-dialog {
  pointer-events: auto;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.18);
}

/* 分页行：与出/退库明细底部留白一致 */
.first-inventory-page .pagination-wrapper {
  display: flex !important;
  align-items: center !important;
  flex-wrap: nowrap !important;
  flex: 0 0 auto !important;
  gap: 12px !important;
  margin-top: 4px !important;
  margin-bottom: 0 !important;
  padding: 4px 0 6px !important;
  min-height: 40px !important;
  overflow: visible !important;
}
.first-inventory-page .pagination-wrapper .pagination-summary {
  flex: 0 1 auto;
  min-width: 0;
  font-size: 13px;
  line-height: 32px;
  color: #606266;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.first-inventory-page .pagination-wrapper .pagination-summary .summary-label {
  font-weight: 700;
}
.first-inventory-page .pagination-wrapper .pagination-summary .summary-num {
  color: #f56c6c;
  font-weight: 600;
}

/* 单价/单位/库存数量/金额/批号 表头色（需压过通用表头色） */
.first-inventory-page .inv-detail-main-table th.col-header-accent > .cell,
.first-inventory-page .inv-detail-main-table .el-table__header-wrapper th.col-header-accent .cell,
.first-inventory-page .inv-detail-main-table .el-table__fixed-header-wrapper th.col-header-accent .cell {
  color: #513AEF !important;
}

/* 主列表：收紧单元格左右间距 */
.first-inventory-page .inv-detail-main-table .el-table__header-wrapper th .cell,
.first-inventory-page .inv-detail-main-table .el-table__fixed-header-wrapper th .cell,
.first-inventory-page .inv-detail-main-table .el-table__body td.el-table__cell > .cell,
.first-inventory-page .inv-detail-main-table .el-table__fixed-body-wrapper td.el-table__cell > .cell {
  padding-left: 6px !important;
  padding-right: 6px !important;
}

/* 勾选/序号列 sticky（对齐耗材档案）：横滑钉左，底部滚动条仍铺满整表并可滑过这两列 */
.first-inventory-page .inv-detail-main-table.el-table {
  position: relative;
}
.first-inventory-page .inv-detail-main-table th.inv-select-col,
.first-inventory-page .inv-detail-main-table td.inv-select-col,
.first-inventory-page .inv-detail-main-table th.el-table-column--selection,
.first-inventory-page .inv-detail-main-table td.el-table-column--selection {
  position: sticky !important;
  left: 0 !important;
  z-index: 3;
  box-sizing: border-box !important;
  border-right: 1px solid #e2e8f0;
}
.first-inventory-page .inv-detail-main-table th.inv-index-col,
.first-inventory-page .inv-detail-main-table td.inv-index-col {
  position: sticky !important;
  left: 48px !important;
  z-index: 3;
  box-sizing: border-box !important;
  border-right: 1px solid #e2e8f0;
}
.first-inventory-page .inv-detail-main-table th.inv-select-col,
.first-inventory-page .inv-detail-main-table th.el-table-column--selection,
.first-inventory-page .inv-detail-main-table th.inv-index-col {
  z-index: 4;
  background-color: #f1f5f9 !important;
}
/* sticky 列默认底：仅未悬停/未选中时钉白/斑马，悬停时交给整行同色规则，避免左右色差 */
.first-inventory-page .inv-detail-main-table .el-table__body tr:not(.inv-row-selected):not(:hover) > td.inv-select-col,
.first-inventory-page .inv-detail-main-table .el-table__body tr:not(.inv-row-selected):not(:hover) > td.el-table-column--selection,
.first-inventory-page .inv-detail-main-table .el-table__body tr:not(.inv-row-selected):not(:hover) > td.inv-index-col {
  background-color: #fff !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body tr.el-table__row--striped:not(.inv-row-selected):not(:hover) > td.inv-select-col,
.first-inventory-page .inv-detail-main-table .el-table__body tr.el-table__row--striped:not(.inv-row-selected):not(:hover) > td.el-table-column--selection,
.first-inventory-page .inv-detail-main-table .el-table__body tr.el-table__row--striped:not(.inv-row-selected):not(:hover) > td.inv-index-col {
  background-color: #fafafa !important;
}
/* sticky 列 .cell 透底，颜色只画在 td 上，避免与右侧 .cell 叠色产生色差 */
.first-inventory-page .inv-detail-main-table td.inv-select-col .cell,
.first-inventory-page .inv-detail-main-table td.el-table-column--selection .cell,
.first-inventory-page .inv-detail-main-table td.inv-index-col .cell,
.first-inventory-page .inv-detail-main-table th.inv-select-col .cell,
.first-inventory-page .inv-detail-main-table th.el-table-column--selection .cell,
.first-inventory-page .inv-detail-main-table th.inv-index-col .cell {
  background-color: transparent !important;
}
/* 取消 ruoyi 全局行悬停位移/阴影/过渡，否则 sticky 列与右侧不同步出现色差 */
.first-inventory-page .inv-detail-main-table .el-table__body tr.el-table__row,
.first-inventory-page .inv-detail-main-table .el-table__body tr.el-table__row:hover {
  transition: none !important;
  transform: none !important;
  box-shadow: none !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body tr > td,
.first-inventory-page .inv-detail-main-table .el-table__body tr > td .cell {
  transition: none !important;
}
.first-inventory-page .pagination-wrapper .pagination-container {
  position: relative !important;
  height: auto !important;
  min-height: 32px !important;
  margin-top: 0 !important;
  margin-bottom: 0 !important;
  margin-left: auto !important;
  padding: 0 4px !important;
  flex: 0 0 auto !important;
  overflow: visible !important;
  background: transparent !important;
}
.first-inventory-page .pagination-wrapper .pagination-container .el-pagination {
  position: relative !important;
  right: auto !important;
  padding: 0 !important;
  white-space: nowrap;
  display: flex !important;
  align-items: center !important;
  flex-wrap: nowrap !important;
}

/* 仅加粗明细表底部横向滚动条 */
.first-inventory-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:vertical {
  width: 8px !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal {
  height: 12px !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #909090 !important;
  border-radius: 4px !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb:hover {
  background: #707070 !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #e8e8e8 !important;
  border-radius: 4px !important;
}

/* 批次号自动换行显示完整 */
.batch-no-text {
  display: inline-block;
  width: 100%;
  white-space: normal;
  word-break: break-all;
  line-height: 18px;
}

/* 表头单行显示，列宽不足时由 min-width 撑开 */
.first-inventory-page .el-table th .cell {
  white-space: nowrap;
}

/* 表头行高对齐耗材产品档案明细框（42px）；caret 仍用原组件，靠 flex 与序号齐平 */
.first-inventory-page .inv-detail-main-table .el-table__header-wrapper th,
.first-inventory-page .inv-detail-main-table .el-table__header-wrapper th.el-table__cell {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  letter-spacing: 0.02em;
  border-right-color: #e2e8f0 !important;
  border-bottom-color: #e2e8f0 !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  vertical-align: middle !important;
}
.first-inventory-page .inv-detail-main-table .el-table__header th.gutter {
  background-color: #f1f5f9 !important;
}
.first-inventory-page .inv-detail-main-table .el-table__header-wrapper th .cell {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  text-align: center !important;
  height: 42px !important;
  line-height: 20px !important;
  box-sizing: border-box !important;
  vertical-align: middle !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
}
.first-inventory-page .inv-detail-main-table .caret-wrapper {
  height: 34px !important;
  width: 24px !important;
  flex-shrink: 0;
  vertical-align: middle !important;
}
.first-inventory-page .inv-detail-main-table .sort-caret {
  left: 7px !important;
}
.first-inventory-page .inv-detail-main-table .sort-caret.ascending {
  border-bottom-color: rgba(48, 49, 51, 0.35);
  top: 5px !important;
}
.first-inventory-page .inv-detail-main-table .sort-caret.descending {
  border-top-color: rgba(48, 49, 51, 0.35);
  bottom: 7px !important;
}
.first-inventory-page .inv-detail-main-table .ascending .sort-caret.ascending {
  border-bottom-color: #2563EB;
}
.first-inventory-page .inv-detail-main-table .descending .sort-caret.descending {
  border-top-color: #2563EB;
}

/* 明细行高与表头一致（42px；表头因升/降序 caret 占高，数据行同步同高） */
.first-inventory-page .inv-detail-main-table .el-table__body td.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  box-sizing: border-box !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body td.el-table__cell > .cell {
  height: 42px !important;
  line-height: 20px !important;
  display: flex !important;
  align-items: center !important;
  box-sizing: border-box !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body td.el-table__cell > .cell .batch-no-text {
  line-height: 16px;
}

/* 本页「更多检索」多选：调短（覆盖 list-page 190px） */
.inv-detail-query .ctk-list-toolbar .toolbar-more-search .more-search-type,
.inv-detail-query .ctk-list-toolbar .toolbar-more-search .more-search-type.el-select,
.inv-detail-query .ctk-list-toolbar .toolbar-more-search .el-select {
  width: 160px !important;
  min-width: 160px !important;
  max-width: 160px !important;
  height: 32px !important;
  overflow: visible !important;
}
.inv-detail-query .ctk-list-toolbar .toolbar-more-search .el-select > .el-input,
.inv-detail-query .ctk-list-toolbar .toolbar-more-search .el-select .el-input__inner {
  width: 160px !important;
  max-width: 160px !important;
  height: 32px !important;
  min-height: 32px !important;
  max-height: 32px !important;
}
.inv-detail-query .ctk-list-toolbar .toolbar-more-search .el-select-dropdown {
  min-width: 160px !important;
}

/* 整行悬停/选中同色（含 sticky 勾选/序号），压过 ruoyi #F5F7FA，消除左右色差 */
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr:hover > td,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr:hover > td .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr:hover > td.inv-select-col,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr:hover > td.el-table-column--selection,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr:hover > td.inv-index-col,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr:hover > td.inv-select-col .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr:hover > td.el-table-column--selection .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr:hover > td.inv-index-col .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table--enable-row-hover .el-table__body tr:hover > td.el-table__cell {
  background-color: #D6EBFF !important;
  background: #D6EBFF !important;
}
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected > td,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected > td .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected > td.inv-select-col,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected > td.el-table-column--selection,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected > td.inv-index-col,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected > td.inv-select-col .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected > td.el-table-column--selection .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected > td.inv-index-col .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.el-table__row--striped.inv-row-selected > td,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.el-table__row--striped.inv-row-selected > td .cell {
  background-color: #B8DAFF !important;
  background: #B8DAFF !important;
}
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected:hover > td,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected:hover > td .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected:hover > td.inv-select-col,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected:hover > td.el-table-column--selection,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected:hover > td.inv-index-col,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected:hover > td.inv-select-col .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected:hover > td.el-table-column--selection .cell,
.app-container.first-inventory-page .inv-detail-main-table.el-table .el-table__body tr.inv-row-selected:hover > td.inv-index-col .cell {
  background-color: #A0CBFF !important;
  background: #A0CBFF !important;
}

/* 计费/启用：与耗材产品档案同款是/否胶囊 */
.first-inventory-page .material-yn-btn {
  display: inline-block;
  min-width: 36px;
  padding: 1px 10px;
  border-radius: 999px;
  font-size: 12px;
  line-height: 20px;
  text-align: center;
  cursor: default;
  user-select: none;
  box-sizing: border-box;
  font-weight: 500;
  border: 1px solid transparent;
}
.first-inventory-page .material-yn-btn--yes {
  color: #1d4ed8;
  background-color: #eff6ff;
  border-color: #bfdbfe;
}
.first-inventory-page .material-yn-btn--no {
  color: #64748b;
  background-color: #f8fafc;
  border-color: #e2e8f0;
}
</style>

<style scoped>
.app-container {
  margin-top: 0;
  padding-top: 0 !important;
  display: flex;
  flex-direction: column;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  overflow: hidden;
  box-sizing: border-box;
}

/* 查询条件样式 */
.query-row-left {
  margin-bottom: 2px;
}

.query-item-inline {
  display: inline-block;
  margin-right: 16px;
  margin-bottom: 2px;
}

.query-item-inline .el-form-item__label {
  width: 80px !important;
}

.query-item-inline .el-form-item {
  margin-bottom: 0;
}

.query-select-wrapper {
  width: 180px;
}

.more-search-item >>> .el-form-item__content {
  line-height: 32px;
  max-width: 100%;
}
.more-search-row {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 8px;
}
.more-search-row--multi {
  flex-wrap: wrap;
  align-items: center;
  max-width: 100%;
}
.more-search-dynamic-field {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 6px;
  height: 32px;
}
.more-search-field-label {
  color: #606266;
  font-size: 12px;
  line-height: 32px;
  white-space: nowrap;
  flex-shrink: 0;
}
.more-search-label {
  color: #606266;
  font-size: 12px;
  line-height: 32px;
  white-space: nowrap;
}

/* 第一行与底行留 8px */
.ctk-query-top-fields {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  width: 100%;
  margin-bottom: 8px;
  box-sizing: border-box;
}
.ctk-more-search-bar--hidden {
  display: none !important;
  height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
}
.more-search-type {
  width: 148px;
  min-width: 148px;
  max-width: 148px;
}
.more-search-input {
  width: 200px;
}
.more-search-input--dynamic {
  width: 180px;
}
.more-search-warehouse-wrap {
  width: 210px;
}
.more-search-warehouse-wrap >>> .el-select {
  width: 100%;
}

.query-row-second {
  margin-top: 0;
  margin-bottom: 0;
}

.query-row-second .el-form-item {
  white-space: nowrap;
  margin-bottom: 0;
}

.query-row-second .el-form-item .el-form-item__content {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
}

/* 第二行：与出/退库明细底行一致，行高与上下留白对齐 */
.query-row-second-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  width: 100%;
  gap: 8px;
  padding-bottom: 0;
}

.query-row-second-inner .el-form-item {
  flex: 0 0 auto;
  margin-bottom: 0 !important;
  margin-right: 0;
  white-space: nowrap;
}

.query-row-second-inner .el-form-item .el-form-item__content {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
}

.ctk-query-actions {
  margin-left: 0;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.query-item-date-range .query-date-start,
.query-item-date-range .query-date-end {
  width: 138px;
}

/* 财务分类多选：标签单行不撑高，行高与出退库一致 */
.inv-category-multi.more-search-select-wrap {
  width: 138px !important;
  min-width: 138px !important;
  max-width: 138px !important;
  height: 32px !important;
  overflow: hidden;
}
.inv-category-multi >>> .el-select,
.inv-category-multi >>> .el-select .el-input {
  width: 100% !important;
  height: 32px !important;
  min-height: 32px !important;
}
.inv-category-multi >>> .el-select--multiple .el-select__tags {
  display: flex !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  overflow: hidden !important;
  max-width: calc(100% - 28px) !important;
  white-space: nowrap !important;
}
.inv-category-multi >>> .el-select--multiple .el-tag {
  max-width: 72px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex-shrink: 1;
  height: 20px !important;
  line-height: 18px !important;
  margin: 2px 0 2px 4px !important;
}
.inv-category-multi >>> .el-select--multiple .el-input__inner {
  height: 32px !important;
  min-height: 32px !important;
}

.query-item-date-range .query-date-start {
  margin-right: 6px;
}
.query-item-date-range .query-date-end {
  margin-left: 6px;
}
.query-item-date-range .query-date-sep {
  margin: 0 2px;
  flex-shrink: 0;
}

.query-input-batch {
  width: 150px;
}
.query-input-material-name {
  width: 170px;
}
.query-input-material-spec,
.query-input-material-model {
  width: 130px;
}
.query-select-billing {
  width: 120px;
}
.query-select-warehouse-cat {
  width: 160px;
}
.query-select-finance-cat {
  width: 200px;
}

.query-item-zero-stock {
  margin-right: 0;
  vertical-align: middle;
}
.query-item-zero-stock .el-button {
  min-width: 72px;
}

.query-row-third {
  margin-bottom: 2px;
}

.query-row-third .el-form-item {
  margin-bottom: 0;
}

/* 查询条件容器：恢复正常留白，勿用负 margin 顶到页签 */
.form-fields-container {
  margin-bottom: 4px;
  margin-top: 0;
  margin-left: 0;
  margin-right: 0;
  flex: 0 0 auto;
}

/* 工具栏与搜索区/明细表间距 4px */
.ctk-list-toolbar.list-toolbar {
  margin-top: 0 !important;
  margin-bottom: 4px !important;
  flex: 0 0 auto;
  flex-wrap: nowrap !important;
  align-items: center !important;
}
.ctk-list-toolbar .list-toolbar-right {
  flex-wrap: nowrap !important;
  flex-shrink: 0;
}

/* 导出/搜索/重置 */
.button-row-inventory {
  margin-top: 0 !important;
  margin-bottom: 0 !important;
  padding-top: 0 !important;
}

.button-row-inventory-flex {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.button-row-left {
  display: flex;
  align-items: center;
  gap: 10px;
}
.button-row-right {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

.table-container {
  margin-top: 0;
  margin-bottom: 0;
  overflow: hidden;
  width: 100%;
  min-width: 0;
  min-height: 0;
  margin-left: 0;
  margin-right: 0;
  position: relative;
  flex: 1 1 auto;
}

/* 仅加粗明细表底部横向滚动条 */
.table-container ::v-deep .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar,
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}
.table-container ::v-deep .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal,
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar:horizontal {
  height: 12px !important;
}
.table-container ::v-deep .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:vertical,
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar:vertical {
  width: 8px !important;
}
.table-container ::v-deep .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-track,
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #e8e8e8 !important;
  border-radius: 4px !important;
}
.table-container ::v-deep .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb,
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #909090 !important;
  border-radius: 4px !important;
}
.table-container ::v-deep .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar-thumb:hover {
  background: #707070 !important;
}

/* 优化表格列间距；表头高度由上方 40px 规则控制，避免 th padding 把文字顶偏 */
.table-container ::v-deep .inv-detail-main-table th.el-table__cell {
  padding: 0 6px !important;
}

.table-container ::v-deep .inv-detail-main-table td.el-table__cell {
  padding-left: 6px !important;
  padding-right: 6px !important;
}

.table-container ::v-deep .inv-detail-main-table thead th.el-table__cell > .cell,
.table-container ::v-deep .inv-detail-main-table tbody td.el-table__cell > .cell {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  word-break: normal;
}

.table-container ::v-deep .inv-detail-main-table .cell {
  padding-left: 6px;
  padding-right: 6px;
}

.table-container ::v-deep .el-table th.col-serial-center .cell {
  text-align: center !important;
  justify-content: center;
}

.table-container ::v-deep .col-serial-center-text {
  display: block;
  width: 100%;
}

.column-panel-head-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.column-dialog-help-icon {
  font-size: 16px;
  color: #f56c6c;
  cursor: help;
  line-height: 1;
}

.column-dialog-help-icon:hover {
  color: #f78989;
}

.column-dialog-help-content {
  max-width: 360px;
  font-size: 13px;
  line-height: 1.5;
  color: #f56c6c;
}

.column-panels {
  display: flex;
  align-items: stretch;
  gap: 12px;
  min-height: 0;
}

.column-panels--single {
  display: block;
  min-height: 0;
}

.column-panels--single .column-panel {
  width: 100%;
}

.column-panel {
  flex: 1;
  min-width: 0;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  background: #fff;
  display: flex;
  flex-direction: column;
}

.column-panel-head {
  padding: 8px 12px;
  background: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
  font-size: 13px;
  font-weight: 600;
  color: #303133;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.column-panel-head-actions .el-button {
  padding: 0 4px;
  font-size: 12px;
}

.column-panel-body {
  flex: 1;
  overflow: auto;
  max-height: 420px;
  padding: 6px 0;
}

.column-panel-empty {
  padding: 24px 12px;
  text-align: center;
  color: #909399;
  font-size: 13px;
}

.column-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  cursor: pointer;
}

.column-row:hover,
.column-row.is-selected {
  background: #f0f7ff;
}

.column-row-label {
  flex: 1;
  min-width: 56px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  color: #303133;
}

.column-row-sortable {
  flex-shrink: 0;
  margin-right: 0;
  white-space: nowrap;
}

.column-row-sortable ::v-deep .el-checkbox__label {
  padding-left: 4px;
  font-size: 12px;
  color: #606266;
}

.column-row-width {
  width: 96px;
  flex-shrink: 0;
}

.column-row-width ::v-deep .el-input__inner {
  padding-left: 4px;
  padding-right: 28px;
}

.column-row-align {
  flex-shrink: 0;
}

.column-row-align ::v-deep .el-radio-button__inner {
  padding: 5px 8px;
}

/* 导出旁打印按钮间距 */
.first-inventory-page .list-toolbar-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 打印区屏外隐藏，避免影响页面布局 */
.inventory-detail-print-root {
  position: fixed;
  left: -10000px;
  top: 0;
  width: 210mm;
  background: #fff;
  color: #000;
  z-index: -1;
  pointer-events: none;
}
.inventory-detail-print-root .inv-print-page {
  page-break-after: always;
  break-after: page;
}
.inventory-detail-print-root .inv-print-page:last-child {
  page-break-after: auto;
  break-after: auto;
}
.inventory-detail-print-root .inv-print-head {
  position: relative;
  margin: 0 0 6px;
  min-height: 28px;
}
.inventory-detail-print-root .inv-print-page-no {
  position: absolute;
  right: 0;
  top: 0;
  font-size: 11px;
  line-height: 1.4;
  font-weight: 400;
}
.inventory-detail-print-root .inv-print-title {
  text-align: center;
  font-size: 14px;
  font-weight: 700;
  margin: 0;
  line-height: 1.6;
  padding: 4px 48px 0;
}
.inventory-detail-print-root .inv-print-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 8px;
  border: 0.15pt solid #bbb;
}
.inventory-detail-print-root .inv-print-table th,
.inventory-detail-print-root .inv-print-table td {
  border: 0.15pt solid #bbb;
  padding: 3px 2px;
  vertical-align: middle;
  word-break: break-all;
}
.inventory-detail-print-root .inv-print-table th {
  font-weight: 700;
  text-align: center;
  padding: 6px 2px;
  line-height: 1.45;
  height: 28px;
  background: #00B0F0 !important;
  color: #fff !important;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.inventory-detail-print-root .inv-print-table td {
  text-align: center;
}
.inventory-detail-print-root .inv-print-table td.td-left {
  text-align: left;
}
.inventory-detail-print-root .inv-print-table tbody td .cell-clip {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-height: 1.25;
  max-height: 2.5em;
  overflow: hidden;
  word-break: break-all;
}
.inventory-detail-print-root .inv-print-table .col-idx { width: 3%; }
.inventory-detail-print-root .inv-print-table .col-wh { width: 6%; }
.inventory-detail-print-root .inv-print-table .col-code { width: 8%; }
.inventory-detail-print-root .inv-print-table .col-name { width: 14%; }
.inventory-detail-print-root .inv-print-table .col-speci { width: 10%; }
.inventory-detail-print-root .inv-print-table .col-unit { width: 3.5%; }
.inventory-detail-print-root .inv-print-table .col-price { width: 5%; }
.inventory-detail-print-root .inv-print-table .col-qty { width: 5%; }
.inventory-detail-print-root .inv-print-table .col-amt { width: 5.5%; }
.inventory-detail-print-root .inv-print-table .col-date { width: 7%; }
.inventory-detail-print-root .inv-print-table .col-batch { width: 6%; }
.inventory-detail-print-root .inv-print-table .col-factory { width: 10%; }
.inventory-detail-print-root .inv-print-table .col-supplier { width: 10%; }
.inventory-detail-print-root .inv-print-table th.col-price,
.inventory-detail-print-root .inv-print-table th.col-qty,
.inventory-detail-print-root .inv-print-table th.col-amt {
  text-align: center;
}
.inventory-detail-print-root .inv-print-table td.col-price,
.inventory-detail-print-root .inv-print-table td.col-qty,
.inventory-detail-print-root .inv-print-table td.col-amt {
  text-align: left;
}
.inventory-detail-print-root .inv-print-table .inv-print-empty-row td {
  height: 22px;
}
.inventory-detail-print-root .inv-print-table .inv-print-subtotal-row td,
.inventory-detail-print-root .inv-print-table .inv-print-total-row td {
  font-weight: 700;
}
.inventory-detail-print-root .inv-print-table .inv-print-subtotal-row td.nowrap,
.inventory-detail-print-root .inv-print-table .inv-print-total-row td.nowrap {
  white-space: nowrap;
}
.inventory-detail-print-root .inv-print-table .inv-print-subtotal-row td .cell-clip,
.inventory-detail-print-root .inv-print-table .inv-print-total-row td .cell-clip {
  -webkit-line-clamp: unset;
  max-height: none;
  overflow: visible;
  display: block;
  white-space: nowrap;
}
</style>
